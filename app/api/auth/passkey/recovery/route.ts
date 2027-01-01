import { NextResponse } from "next/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { isTrustedPasskeyOrigin } from "@/server/auth/passkey-config";
import { beginPasskeyRecoveryRegistration, finishPasskeyRecoveryRegistration } from "@/server/auth/passkey-recovery";
import { checkRateLimit } from "@/server/auth/session";
import { hashToken } from "@/server/auth/crypto";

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
    if (!body || typeof body !== "object" || typeof body.token !== "string") return reply({ error: "Permintaan tidak valid." }, 400);
    const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!(await checkRateLimit("passkey-recovery-ip:" + ip, 20)).allowed) return reply({ error: "Terlalu banyak percobaan." }, 429);
    if (!(await checkRateLimit("passkey-recovery:" + hashToken(body.token), 8)).allowed) return reply({ error: "Terlalu banyak percobaan." }, 429);
    if (body.action === "options") {
      const result = await beginPasskeyRecoveryRegistration(body.token);
      return result ? reply(result) : reply({ error: "Tautan pemulihan tidak valid atau sudah kedaluwarsa." }, 400);
    }
    if (body.action === "verify" && typeof body.challengeId === "string" && body.response?.type === "public-key") {
      const verified = await finishPasskeyRecoveryRegistration(body.token, body.challengeId, body.response as RegistrationResponseJSON);
      return verified ? reply({ verified: true }) : reply({ error: "Pendaftaran Passkey gagal atau tautan sudah tidak berlaku." }, 400);
    }
    return reply({ error: "Permintaan tidak valid." }, 400);
  } catch {
    return reply({ error: "Pemulihan Passkey gagal." }, 400);
  }
}
