import { beginPasskeyReauthentication, finishPasskeyReauthentication } from "@/server/auth/passkey-authentication";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { NextResponse } from "next/server";
import { and, eq, isNotNull } from "drizzle-orm";
import { getDb, passkeys, auditLogs, accounts } from "@/server/db";
import { getSession, checkRateLimit } from "@/server/auth/session";
import { verifyPassword } from "@/server/auth/crypto";
import { isTrustedPasskeyOrigin } from "@/server/auth/passkey-config";

export const runtime = "nodejs";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    if (!isTrustedPasskeyOrigin(request)) return reply({ error: "Origin tidak diizinkan." }, 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Format tidak valid." }, 415);
    const raw = await request.text();
    if (raw.length > 65536) return reply({ error: "Permintaan terlalu besar." }, 413);
    const body = JSON.parse(raw);
    if (!body || typeof body.id !== "string" || !body.id || body.id.length > 2048) return reply({ error: "Permintaan tidak valid." }, 400);
    const current = await getSession();
    if (!current || current.account.mustChangePassword) return reply({ error: "Akses ditolak." }, 403);
    const limit = await checkRateLimit("passkey-revoke:" + current.account.id, 5);
    if (!limit.allowed) return reply({ error: "Terlalu banyak percobaan." }, 429);
    const operation = JSON.stringify(["revoke", body.id]);
    if (body.action === "reauth-options") {
      const result = await beginPasskeyReauthentication(current.session.id, current.account.id, operation);
      return result ? reply(result) : reply({ error: "Autentikasi ulang tidak diizinkan." }, 403);
    }
    if (body.action === "reauth-verify") {
      if (typeof body.challengeId !== "string" || !body.response || typeof body.response !== "object") return reply({ error: "Permintaan tidak valid." }, 400);
      if (!(await finishPasskeyReauthentication(current.session.id, current.account.id, operation, body.challengeId, body.response as AuthenticationResponseJSON))) return reply({ error: "Autentikasi ulang gagal." }, 403);
    } else {
      if (body.action !== undefined || typeof body.password !== "string" || !body.password || body.password.length > 1024) return reply({ error: "Permintaan tidak valid." }, 400);
      if (!(await verifyPassword(body.password, current.account.passwordHash))) return reply({ error: "Password tidak valid." }, 403);
    }
    const removed = await getDb().transaction(async (tx) => {
      // Serialize self-revocations for this account before counting credentials.
      const [account] = await tx.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.id, current.account.id), eq(accounts.passwordHash, current.account.passwordHash), eq(accounts.mustChangePassword, false), eq(accounts.status, "AKTIF"), eq(accounts.approvalStatus, "DISETUJUI"))).for("update");
      if (!account) return "denied" as const;
      const keys = await tx.select({ id: passkeys.id }).from(passkeys).where(eq(passkeys.accountId, account.id)).limit(2);
      if (keys.length === 1 && keys[0].id === body.id) return "last" as const;
      // Do not silently restore password login by removing the last tested credential.
      if (process.env.PASSKEY_ONLY_ENROLLED === "true" && current.account.role !== "SUPER_ADMIN") {
        const verified = await tx.select({ id: passkeys.id }).from(passkeys).where(and(eq(passkeys.accountId, account.id), isNotNull(passkeys.lastUsedAt))).limit(2);
        if (verified.length === 1 && verified[0].id === body.id) return "lastVerified" as const;
      }
      const rows = await tx.delete(passkeys).where(and(eq(passkeys.id, body.id), eq(passkeys.accountId, current.account.id))).returning({ id: passkeys.id });
      if (rows.length) {
        await tx.insert(auditLogs).values({
          actorAccountId: current.account.id,
          actorRole: current.account.role,
          actorUsername: current.account.username,
          action: "PASSKEY_REVOKED",
          objectType: "account",
          objectId: current.account.id,
          metadata: { revokedPasskeyCount: rows.length },
        });
      }
      return rows;
    });
    if (removed === "denied") return reply({ error: "Akses ditolak." }, 403);
    if (removed === "lastVerified") return reply({ error: "Gunakan Passkey tambahan untuk login sebelum mencabut Passkey terverifikasi terakhir." }, 409);
    if (removed === "last") return reply({ error: "Passkey terakhir tidak dapat dicabut. Daftarkan Passkey tambahan terlebih dahulu." }, 409);
    return removed.length ? reply({ revoked: true }) : reply({ error: "Passkey tidak ditemukan." }, 404);
  } catch {
    return reply({ error: "Pencabutan passkey gagal." }, 400);
  }
}
