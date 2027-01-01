import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { createInitialSuperAdmin, hasActiveSuperAdmin } from "@/server/domain/setup";

export async function GET() {
  try {
    return Response.json({ hasSuperAdmin: await hasActiveSuperAdmin() });
  } catch {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Request body harus berupa JSON valid." } }, { status: 400 });
    }

    const result = await createInitialSuperAdmin(body);
    if (!result.ok) {
      return Response.json({ error: { code: result.code, message: result.message } }, { status: result.status });
    }
    return Response.json({ success: true, token: result.token }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}
