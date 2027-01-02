import { NextResponse } from "next/server";
import type { RegistrationResponseJSON, AuthenticationResponseJSON } from "@simplewebauthn/server";
import { isTrustedPasskeyOrigin } from "@/server/auth/passkey-config";
import { finishPasskeyRegistration, beginRegistrationReauthentication, authorizeRegistrationWithPasskey, beginRegistrationPasskey, finishRegistrationPasskeyUnauth } from "@/server/auth/passkey-registration";

export const runtime = "nodejs";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    if (!isTrustedPasskeyOrigin(request)) return reply({ error: "Origin tidak diizinkan." }, 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return reply({ error: "Format tidak valid." }, 415);
    }
    const raw = await request.text();
    if (raw.length > 65536) return reply({ error: "Permintaan terlalu besar." }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return reply({ error: "JSON tidak valid." }, 400); }
    if (!body || typeof body !== "object") return reply({ error: "Permintaan tidak valid." }, 400);
    if (body.action === "reauth-options") {
      const result = await beginRegistrationReauthentication();
      return result ? reply(result) : reply({ error: "Autentikasi ulang tidak diizinkan." }, 403);
    }
    if (body.action === "reauth-verify" && typeof body.challengeId === "string" && body.response && typeof body.response === "object") {
      const result = await authorizeRegistrationWithPasskey(body.challengeId, body.response as AuthenticationResponseJSON);
      return result ? reply(result) : reply({ error: "Autentikasi ulang gagal." }, 403);
    }
    if (body.action === "options") return reply({ error: "Pendaftaran awal harus melalui pemulihan Passkey oleh Super Admin." }, 403);
    if (body.action === "register-options" && typeof body.accountId === "string" && typeof body.registrationToken === "string") {
      const result = await beginRegistrationPasskey(body.accountId, body.registrationToken);
      return result ? reply(result) : reply({ error: "Pendaftaran passkey tidak diizinkan." }, 403);
    }
    if (body.action === "register-verify" && typeof body.challengeId === "string" && body.response && typeof body.response === "object" && typeof body.accountId === "string" && typeof body.registrationToken === "string") {
      const verified = await finishRegistrationPasskeyUnauth(body.challengeId, body.response as RegistrationResponseJSON, body.accountId, body.registrationToken);
      return verified ? reply({ verified: true }) : reply({ error: "Verifikasi passkey gagal." }, 400);
    }
    if (body.action === "verify" && typeof body.challengeId === "string" && body.response && typeof body.response === "object") {
      const verified = await finishPasskeyRegistration(body.challengeId, body.response as RegistrationResponseJSON);
      return verified ? reply({ verified: true }) : reply({ error: "Verifikasi passkey gagal." }, 400);
    }
    return reply({ error: "Permintaan tidak valid." }, 400);
  } catch {
    return reply({ error: "Registrasi passkey gagal." }, 400);
  }
}
