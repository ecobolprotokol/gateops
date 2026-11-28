import { getSession } from "@/server/auth/session";
import { forceChangePassword } from "@/server/auth/session";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    const body = await request.json();
    const { newPassword, confirmPassword } = body;

    if (!newPassword || !confirmPassword) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Semua field wajib diisi" } }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Konfirmasi password tidak cocok" } }, { status: 400 });
    }

    const result = await forceChangePassword(session.account.id, newPassword);

    if (!result.success) {
      return Response.json({ error: { code: "VALIDATION_FAILED", message: result.error } }, { status: 400 });
    }

    return Response.json({ success: true });
  } catch {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}