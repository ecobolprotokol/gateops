import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import {
  getNewsById,
  updateNews,
  deleteNews,
  setNewsPublished,
  newsSchema,
} from "@/server/domain/news";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { z } from "zod";

const idSchema = z.string().uuid();
const publishSchema = z.object({ isPublished: z.boolean() });

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHENTICATED") return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
  if (message === "MUST_CHANGE_PASSWORD") return Response.json({ error: { code: ERROR_CODES.MUST_CHANGE_PASSWORD, message: getErrorMessage(ERROR_CODES.MUST_CHANGE_PASSWORD) } }, { status: 403 });
  if (message === "FORBIDDEN" || message.startsWith("FORBIDDEN:")) return Response.json({ error: { code: ERROR_CODES.FORBIDDEN, message: getErrorMessage(ERROR_CODES.FORBIDDEN) } }, { status: 403 });
  if (message.startsWith("NOT_FOUND:")) return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: message.slice(10) } }, { status: 404 });
  if (message.startsWith("CONFLICT:")) return Response.json({ error: { code: ERROR_CODES.CONFLICT, message: message.slice(8) } }, { status: 409 });
  if (message.startsWith("VALIDATION_FAILED:")) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: message.slice(18) } }, { status: 400 });
  return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "news:read");
    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const newsItem = await getNewsById(id, session.account.id, session.account.role);
    if (!newsItem) return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: getErrorMessage(ERROR_CODES.NOT_FOUND) } }, { status: 404 });
    return Response.json({ news: newsItem });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "news:update");
    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const parsed = newsSchema.partial().safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: parsed.error.issues[0]?.message ?? getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    }
    const updated = await updateNews(session.account, id, parsed.data);
    return Response.json({ news: updated });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "news:delete");
    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    await deleteNews(session.account, id);
    return Response.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "news:update");
    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const parsed = publishSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    }
    const updated = await setNewsPublished(session.account, id, parsed.data.isPublished);
    return Response.json({ news: updated });
  } catch (error) {
    return errorResponse(error);
  }
}
