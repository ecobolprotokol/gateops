"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import {
  createNews,
  updateNews,
  deleteNews,
  setNewsPublished,
  getNewsList,
  getNewsById,
  markNewsRead,
  getUnreadNewsCount,
  isAdminRole,
  newsSchema,
  type NewsInput,
} from "@/server/domain/news";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function createNewsAction(formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "news:create");

  const data: NewsInput = {
    isPublished: formData.get("isPublished") !== "false",
    category: (formData.get("category") ?? undefined) as NewsInput["category"],
    isPinned: formData.has("isPinned") ? formData.get("isPinned") === "true" : undefined,
    title: formData.get("title") as string,
    excerpt: (formData.get("excerpt") as string) || undefined,
    content: formData.get("content") as string,
    audience: (formData.get("audience") as "SEMUA" | "PRAJURIT" | "ADMIN") || "SEMUA",
    expiresAt: (formData.get("expiresAt") as string) || undefined,
  };

  const parsed = newsSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await createNews(session.account, parsed.data);
  if ("error" in result) return { error: result.error };

  revalidatePath("/berita");
  revalidatePath("/pengelolaan/berita");
  revalidatePath("/komando");
  revalidatePath("/beranda");
  return { success: true };
}

export async function updateNewsAction(newsId: string, formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "news:update");

  const data: Partial<NewsInput> = {
    category: (formData.get("category") ?? undefined) as NewsInput["category"],
    isPinned: formData.has("isPinned") ? formData.get("isPinned") === "true" : undefined,
    title: formData.get("title") as string,
    excerpt: (formData.get("excerpt") as string) || null,
    content: formData.get("content") as string,
    audience: (formData.get("audience") as "SEMUA" | "PRAJURIT" | "ADMIN") || undefined,
    expiresAt: (formData.get("expiresAt") as string) || null,
  };

  const parsed = newsSchema.partial().safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await updateNews(session.account, newsId, parsed.data);
  if ("error" in result) return { error: result.error };

  revalidatePath("/berita");
  revalidatePath("/pengelolaan/berita");
  revalidatePath("/komando");
  revalidatePath("/beranda");
  return { success: true };
}

export async function deleteNewsAction(newsId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "news:delete");

  await deleteNews(session.account, newsId);

  revalidatePath("/berita");
  revalidatePath("/pengelolaan/berita");
  revalidatePath("/komando");
  revalidatePath("/beranda");
  return { success: true };
}

export async function publishNewsAction(newsId: string, isPublished: boolean) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "news:update");

  await setNewsPublished(session.account, newsId, isPublished);

  revalidatePath("/berita");
  revalidatePath("/pengelolaan/berita");
  revalidatePath("/komando");
  revalidatePath("/beranda");
  return { success: true };
}

export async function getNewsListAction(filters: {
  category?: "BERITA" | "PENGUMUMAN" | "ALL";
  search?: string;
  audience?: "SEMUA" | "PRAJURIT" | "ADMIN" | "ALL";
  published?: "published" | "unpublished" | "all";
  page?: number;
  pageSize?: number;
} = {}) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "news:read");

  return getNewsList({
    ...filters,
    published: isAdminRole(session.account.role) ? filters.published : "published",
    viewerAccountId: session.account.id,
    viewerRole: session.account.role,
  });
}

export async function getNewsByIdAction(newsId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "news:read");

  return getNewsById(newsId, session.account.id, session.account.role);
}

export async function markNewsReadAction(newsId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "news:read");

  const item = await getNewsById(newsId, session.account.id, session.account.role);
  if (!item || !item.isPublished || (item.expiresAt && new Date(item.expiresAt) < new Date())) return { error: "Berita tidak tersedia." };
  await markNewsRead(session.account.id, newsId);
  return { success: true };
}

export async function getUnreadNewsCountAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "news:read");

  const count = await getUnreadNewsCount(session.account.id, "ALL", session.account.role);
  return { count };
}
