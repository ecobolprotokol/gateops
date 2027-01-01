import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import {
  getNewsList,
  createNews,
  newsSchema,
} from "@/server/domain/news";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { z } from "zod";

const listQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(25),
  category: z.enum(["BERITA", "PENGUMUMAN", "ALL"]).default("ALL"),
  search: z.string().trim().optional(),
  audience: z.enum(["SEMUA", "PRAJURIT", "ADMIN", "ALL"]).default("ALL"),
  published: z.enum(["published", "unpublished", "all"]).default("published"),
});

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

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "news:read");

    const url = new URL(request.url);
    const parsed = listQuerySchema.safeParse({
      page: url.searchParams.get("page") ?? undefined,
      pageSize: url.searchParams.get("pageSize") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
      audience: url.searchParams.get("audience") ?? "ALL",
      published: url.searchParams.get("published") ?? "published",
    });
    if (!parsed.success) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    }

    const { page, pageSize, search, audience, published } = parsed.data;
    const result = await getNewsList({
      category: parsed.data.category,
      page,
      pageSize,
      search,
      audience: audience === "ALL" ? "ALL" : audience,
      published,
      viewerAccountId: session.account.id,
      viewerRole: session.account.role,
    });
    return Response.json({ data: result.data, total: result.total, page, pageSize });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "news:create");

    const parsed = newsSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: parsed.error.issues[0]?.message ?? getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    }

    const result = await createNews(session.account, parsed.data);
    return Response.json({ news: result.news }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
