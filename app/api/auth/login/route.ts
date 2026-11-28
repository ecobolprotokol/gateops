import { createSession, verifyLogin } from "@/server/auth/session";
import { type Account } from "@/server/db/schema";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return Response.json({ error: { code: "VALIDATION_FAILED", message: "Username dan password wajib diisi." } }, { status: 400 });
    }

    const result = await verifyLogin(username, password);

    if (!result || result.error || !result.account) {
      return Response.json({ error: { code: "INVALID_CREDENTIALS", message: result?.error || "Username atau password salah." } }, { status: 401 });
    }

    const account = result.account;
    await createSession(account.id);

    return Response.json({
      role: account.role,
      mustChangePassword: account.mustChangePassword,
    });
  } catch {
    return Response.json({ error: { code: "INTERNAL_ERROR", message: "Terjadi kesalahan. Silakan coba lagi." } }, { status: 500 });
  }
}