import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { hasActiveSuperAdmin } from "@/server/domain/setup";

export async function GET() {
  try {
    return Response.json({ hasSuperAdmin: await hasActiveSuperAdmin() });
  } catch {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}
