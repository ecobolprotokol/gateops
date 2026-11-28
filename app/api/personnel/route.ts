import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getPersonnelList } from "@/server/domain/personnel";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "personnel:read");

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const status = (searchParams.get("status") as "AKTIF" | "NONAKTIF" | "MENUNGGU" | "ALL") || "ALL";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "25", 10);

    const result = await getPersonnelList({ search, status, page, pageSize });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}