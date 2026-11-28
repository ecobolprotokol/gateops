import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getGpsList } from "@/server/domain/gps";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "gps:read");

    const data = await getGpsList();

    return Response.json({ data });
  } catch (error) {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}