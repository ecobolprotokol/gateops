import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getGpsForPersonnel } from "@/server/domain/gps";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    const { id } = await params;

    if (session.account.role === "PERSONEL") {
      requirePermission(session.account, "gps:report");
      if (id !== session.account.id) {
        return Response.json({ error: { code: ERROR_CODES.FORBIDDEN, message: getErrorMessage(ERROR_CODES.FORBIDDEN) } }, { status: 403 });
      }
    } else {
      requirePermission(session.account, "gps:read");
    }

    const gps = await getGpsForPersonnel(id);

    return Response.json({ gps });
  } catch (error) {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}