import { registerPersit } from "@/server/domain/persit";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { nrp, nama, username, password } = body;

    if (!nrp || !nama || !username || !password) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Semua field wajib diisi" } }, { status: 400 });
    }

    const result = await registerPersit({ nrp, nama, username, password });

    return Response.json({ success: true, account: result.account });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan. Silakan coba lagi.";
    
    if (message.startsWith("NOT_FOUND:")) {
      return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: message.slice(10) } }, { status: 404 });
    }
    if (message.startsWith("CONFLICT:")) {
      return Response.json({ error: { code: "CONFLICT", message: message.slice(8) } }, { status: 409 });
    }
    if (message.startsWith("VALIDATION_FAILED:")) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: message.slice(17) } }, { status: 400 });
    }
    
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}