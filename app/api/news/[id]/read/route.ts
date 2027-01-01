import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getNewsById, markNewsRead } from "@/server/domain/news";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { z } from "zod";

const idSchema = z.string().uuid();

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHENTICATED") return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
  if (message === "MUST_CHANGE_PASSWORD") return Response.json({ error: { code: ERROR_CODES.MUST_CHANGE_PASSWORD, message: getErrorMessage(ERROR_CODES.MUST_CHANGE_PASSWORD) } }, { status: 403 });
  if (message === "FORBIDDEN" || message.startsWith("FORBIDDEN:")) return Response.json({ error: { code: ERROR_CODES.FORBIDDEN, message: getErrorMessage(ERROR_CODES.FORBIDDEN) } }, { status: 403 });
  if (message.startsWith("NOT_FOUND:")) return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: message.slice(10) } }, { status: 404 });
  return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
}

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "news:read");
    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const item = await getNewsById(id, session.account.id, session.account.role);
    if (!item || !item.isPublished || (item.expiresAt && new Date(item.expiresAt) <= new Date())) {
      return errorResponse(new Error("NOT_FOUND:Berita tidak tersedia."));
    }
    await markNewsRead(session.account.id, id);
    return Response.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
