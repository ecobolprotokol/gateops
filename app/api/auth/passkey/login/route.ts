import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { beginPasskeyAuthentication, finishPasskeyAuthentication } from "@/server/auth/passkey-authentication";
import { isTrustedPasskeyOrigin } from "@/server/auth/passkey-config";
import { checkRateLimit } from "@/server/auth/session";

export const runtime = "nodejs";
const COOKIE = "gateops_passkey_challenge";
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
    const jar = await cookies();
    const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (body?.action === "options" && (body.username === undefined || typeof body.username === "string")) {
      if (!(await checkRateLimit("passkey-options:" + ip)).allowed) return reply({ error: "Terlalu banyak percobaan." }, 429);
      const binding = randomBytes(32).toString("base64url");
      const result = await beginPasskeyAuthentication(binding, body.username);
      if (!result) return reply({ error: "Akun tidak ditemukan, belum memiliki Passkey, atau belum dapat digunakan." }, 401);
      jar.set(COOKIE, binding, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/auth/passkey/login", maxAge: 300 });
      return reply(result);
    }
    if (body?.action === "verify" && typeof body.challengeId === "string" && body.response?.type === "public-key") {
      if (!(await checkRateLimit("passkey-verify:" + ip)).allowed) return reply({ error: "Terlalu banyak percobaan." }, 429);
      const binding = jar.get(COOKIE)?.value;
      if (!binding) return reply({ error: "Challenge tidak valid." }, 400);
      jar.set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/auth/passkey/login", maxAge: 0 });
      const verified = await finishPasskeyAuthentication(body.challengeId, binding, body.response as AuthenticationResponseJSON);
      return verified ? reply({ verified: true }) : reply({ error: "Login passkey gagal." }, 401);
    }
    return reply({ error: "Permintaan tidak valid." }, 400);
  } catch {
    return reply({ error: "Login passkey gagal." }, 400);
  }
}
