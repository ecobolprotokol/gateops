// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and, or, ilike, desc, count, isNull, gte, ne, inArray } from "drizzle-orm";
import { getDb, withTransaction } from "../db";
import { accounts, news, newsReads, newsMedia, type Account, type NewNews, type News } from "../db/schema";
import { createAuditLogInTransaction } from "../audit";
import { z } from "zod";

export const newsSchema = z.object({
  title: z.string().trim().min(3, "Judul minimal 3 karakter").max(200, "Judul maksimal 200 karakter"),
  excerpt: z.string().trim().max(300, "Ringkasan maksimal 300 karakter").optional().nullable(),
  content: z.string().trim().min(1, "Konten wajib diisi").max(5000, "Konten maksimal 5000 karakter"),
  audience: z.enum(["SEMUA", "PRAJURIT", "ADMIN"]).default("SEMUA"),
  expiresAt: z.string().refine(v => v === "" || Number.isFinite(Date.parse(v)), "Tanggal kedaluwarsa tidak valid").optional().nullable(),
  isPublished: z.boolean().optional(),
  category: z.enum(["BERITA", "PENGUMUMAN"]).optional(),
  isPinned: z.boolean().optional(),
});

export type NewsInput = z.infer<typeof newsSchema>;

export type SafeNews = Omit<NewNews, never> & {
  id: string;
  authorNama: string;
  authorRole: string;
  isRead: boolean;
  readerCount?: number;
  hasCover?: boolean;
  hasAttachment?: boolean;
};

function toSafeNews(item: News & { authorNama?: string; authorRole?: string; isRead?: boolean }): SafeNews {
  return {
    id: item.id,
    title: item.title,
    excerpt: item.excerpt ?? null,
    content: item.content,
    category: item.category,
    isPinned: item.isPinned,
    audience: item.audience,
    authorAccountId: item.authorAccountId,
    authorNama: item.authorNama ?? "",
    authorRole: item.authorRole ?? "",
    isPublished: item.isPublished,
    publishedAt: item.publishedAt,
    expiresAt: item.expiresAt,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    isRead: item.isRead ?? false,
  };
}

function deriveExcerpt(excerpt: string | null | undefined, content: string): string | null {
  const trimmed = excerpt?.trim();
  if (trimmed) return trimmed.slice(0, 300);
  const flat = content.replace(/\s+/g, " ").trim();
  if (!flat) return null;
  return flat.slice(0, 300);
}

export async function createNews(actor: Account, data: NewsInput): Promise<{ news: SafeNews }> {
  data = newsSchema.parse(data);
  return withTransaction(async (tx) => {
    const now = new Date();
    const isPublished = data.isPublished ?? true;
    const publishedAt = isPublished ? now : null;

    const result = await tx
      .insert(news)
      .values({
        title: data.title,
        excerpt: deriveExcerpt(data.excerpt, data.content),
        content: data.content,
        category: data.category ?? "BERITA",
        isPinned: data.isPinned ?? false,
        audience: data.audience,
        authorAccountId: actor.id,
        isPublished,
        publishedAt,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const created = result[0];
    await createAuditLogInTransaction(tx, actor, "NEWS_CREATED", "news", created.id, {});

    return { news: toSafeNews({ ...created, authorNama: actor.nama, authorRole: actor.role, isRead: false }) };
  });
}

export async function updateNews(
  actor: Account,
  newsId: string,
  data: Partial<NewsInput>
): Promise<SafeNews> {
  data = newsSchema.partial().parse(data);
  return withTransaction(async (tx) => {
    const existing = await tx.select().from(news).where(eq(news.id, newsId)).limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Berita tidak ditemukan.");

    const updates: Partial<NewNews> = { updatedAt: new Date() };
    const changedFields: string[] = [];

    if (data.title !== undefined && data.title !== existing[0].title) {
      updates.title = data.title;
      changedFields.push("title");
    }
    if (data.excerpt !== undefined) {
      const effectiveContent = data.content ?? existing[0].content;
      const newExcerpt = deriveExcerpt(data.excerpt, effectiveContent);
      if (newExcerpt !== existing[0].excerpt) {
        updates.excerpt = newExcerpt;
        changedFields.push("excerpt");
      }
    }
    if (data.content !== undefined && data.content !== existing[0].content) {
      updates.content = data.content;
      changedFields.push("content");
    }
    if (data.audience !== undefined && data.audience !== existing[0].audience) {
      updates.audience = data.audience;
      changedFields.push("audience");
    }
    if (data.category !== undefined) { updates.category = data.category; changedFields.push("category"); }
    if (data.isPinned !== undefined) { updates.isPinned = data.isPinned; changedFields.push("isPinned"); }
    if (data.expiresAt !== undefined) {
      updates.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
      changedFields.push("expiresAt");
    }

    if (changedFields.length > 0) {
      await tx.update(news).set(updates).where(eq(news.id, newsId));
      await createAuditLogInTransaction(tx, actor, "NEWS_UPDATED", "news", newsId, {
        changedFields,
      });
    }

    const updated = await tx.select().from(news).where(eq(news.id, newsId)).limit(1);
    return toSafeNews({ ...updated[0], authorNama: actor.nama, authorRole: actor.role, isRead: false });
  });
}

export async function deleteNews(actor: Account, newsId: string): Promise<void> {
  await withTransaction(async (tx) => {
    const existing = await tx.select().from(news).where(eq(news.id, newsId)).limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Berita tidak ditemukan.");

    await tx.delete(newsReads).where(eq(newsReads.newsId, newsId));
    await tx.delete(news).where(eq(news.id, newsId));

    await createAuditLogInTransaction(tx, actor, "NEWS_DELETED", "news", newsId, {});
  });
}

export async function setNewsPublished(actor: Account, newsId: string, isPublished: boolean): Promise<SafeNews> {
  return withTransaction(async (tx) => {
    const existing = await tx.select().from(news).where(eq(news.id, newsId)).limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Berita tidak ditemukan.");

    const updates: Partial<NewNews> = { isPublished, updatedAt: new Date() };
    if (isPublished && !existing[0].isPublished) {
      updates.publishedAt = new Date();
    } else if (!isPublished) {
      updates.publishedAt = null;
    }

    await tx.update(news).set(updates).where(eq(news.id, newsId));
    await createAuditLogInTransaction(tx, actor, isPublished ? "NEWS_PUBLISHED" : "NEWS_UNPUBLISHED", "news", newsId, {});

    const updated = await tx.select().from(news).where(eq(news.id, newsId)).limit(1);
    return toSafeNews({ ...updated[0], authorNama: actor.nama, authorRole: actor.role, isRead: false });
  });
}

export function isAdminRole(viewerRole?: string): boolean {
  return viewerRole === "SUPER_ADMIN" || viewerRole === "KOMANDAN";
}

export async function getNewsList(
  filters: {
    category?: "BERITA" | "PENGUMUMAN" | "ALL";
    search?: string;
    audience?: "SEMUA" | "PRAJURIT" | "ADMIN" | "ALL";
    published?: "published" | "unpublished" | "all";
    page?: number;
    pageSize?: number;
    viewerAccountId?: string;
    viewerRole?: string;
  } = {}
): Promise<{ data: SafeNews[]; total: number }> {
  const {
    search,
    audience = "ALL",
    published = "published",
    page: requestedPage = 1,
    pageSize: requestedPageSize = 25,
    viewerAccountId,
    viewerRole,
  } = filters;
  const db = getDb();

  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, 100000)) : 1;
  const pageSize = Number.isSafeInteger(requestedPageSize) ? Math.max(1, Math.min(requestedPageSize, 100)) : 25;
  const conditions = [];
  if (!isAdminRole(viewerRole) || published === "published") conditions.push(or(isNull(news.expiresAt), gte(news.expiresAt, new Date())));
  if (!isAdminRole(viewerRole)) {
    conditions.push(ne(news.audience, "ADMIN"), eq(news.isPublished, true));
  }

  if (filters.category === "BERITA" || filters.category === "PENGUMUMAN") conditions.push(eq(news.category, filters.category));
  if (search) {
    conditions.push(or(ilike(news.title, `%${search}%`), ilike(news.content, `%${search}%`))!);
  }
  if (audience !== "ALL") {
    conditions.push(eq(news.audience, audience));
  } else if (!isAdminRole(viewerRole)) {
    conditions.push(ne(news.audience, "ADMIN"));
  }
  if (published === "published") conditions.push(eq(news.isPublished, true));
  else if (published === "unpublished") conditions.push(eq(news.isPublished, false));

  const whereClause = and(...conditions);

  const totalResult = await db.select({ count: count() }).from(news).where(whereClause);
  const total = totalResult[0]?.count ?? 0;

  const rows = await db
    .select({
      id: news.id,
      title: news.title,
      excerpt: news.excerpt,
      content: news.content,
      category: news.category,
      isPinned: news.isPinned,
      audience: news.audience,
      authorAccountId: news.authorAccountId,
      isPublished: news.isPublished,
      publishedAt: news.publishedAt,
      expiresAt: news.expiresAt,
      createdAt: news.createdAt,
      updatedAt: news.updatedAt,
      authorNama: accounts.nama,
      authorRole: accounts.role,
    })
    .from(news)
    .leftJoin(accounts, eq(news.authorAccountId, accounts.id))
    .where(whereClause)
    .orderBy(desc(news.isPinned), desc(news.createdAt), desc(news.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  let readNewsIds: string[] = [];
  if (viewerAccountId && rows.length > 0) {
    const readRows = await db
      .select({ newsId: newsReads.newsId })
      .from(newsReads)
      .where(and(eq(newsReads.accountId, viewerAccountId), inArray(newsReads.newsId, rows.map(r => r.id))));
    readNewsIds = readRows.map(r => r.newsId);
  }
  const readSet = new Set(readNewsIds);

  const data = rows.map(r => toSafeNews({
    ...r,
    authorNama: r.authorNama ?? "",
    authorRole: r.authorRole ?? "",
    isRead: readSet.has(r.id),
  }));

  if (rows.length) {
    const media = await db.select({newsId: newsMedia.newsId, kind: newsMedia.kind}).from(newsMedia).where(inArray(newsMedia.newsId, rows.map(r => r.id)));
    for (const item of data) {
      item.hasCover = media.some(m => m.newsId === item.id && m.kind === "cover");
      item.hasAttachment = media.some(m => m.newsId === item.id && m.kind === "attachment");
    }
  }
  if (isAdminRole(viewerRole) && rows.length > 0) {
    const counts = await db.select({ newsId: newsReads.newsId, total: count() })
      .from(newsReads)
      .where(inArray(newsReads.newsId, rows.map(r => r.id)))
      .groupBy(newsReads.newsId);
    const byId = new Map(counts.map(r => [r.newsId, r.total]));
    for (const item of data) item.readerCount = byId.get(item.id) ?? 0;
  }
  return { data, total };
}

export async function getNewsById(
  id: string,
  viewerAccountId?: string,
  viewerRole?: string
): Promise<SafeNews | null> {
  const db = getDb();
  const result = await db
    .select({
      id: news.id,
      title: news.title,
      excerpt: news.excerpt,
      content: news.content,
      category: news.category,
      isPinned: news.isPinned,
      audience: news.audience,
      authorAccountId: news.authorAccountId,
      isPublished: news.isPublished,
      publishedAt: news.publishedAt,
      expiresAt: news.expiresAt,
      createdAt: news.createdAt,
      updatedAt: news.updatedAt,
      authorNama: accounts.nama,
      authorRole: accounts.role,
    })
    .from(news)
    .leftJoin(accounts, eq(news.authorAccountId, accounts.id))
    .where(eq(news.id, id))
    .limit(1);

  if (result.length === 0) return null;
  const item = result[0];

  const isAdmin = isAdminRole(viewerRole);
  const audienceOk = isAdmin || item.audience !== "ADMIN";
  const canSeeContent = item.isPublished || isAdmin;
  if (!canSeeContent || !audienceOk || (!isAdmin && item.expiresAt && item.expiresAt < new Date())) return null;

  let isRead = false;
  if (viewerAccountId) {
    const read = await db.select({ id: newsReads.id }).from(newsReads).where(and(eq(newsReads.newsId, id), eq(newsReads.accountId, viewerAccountId))).limit(1);
    isRead = read.length > 0;
  }

  const media = await db.select({kind: newsMedia.kind}).from(newsMedia).where(eq(newsMedia.newsId,id));
  return {...toSafeNews({ ...item, authorNama: item.authorNama ?? "", authorRole: item.authorRole ?? "", isRead }), hasCover: media.some(m=>m.kind==="cover"), hasAttachment: media.some(m=>m.kind==="attachment")};
}

export async function markNewsRead(accountId: string, newsId: string): Promise<void> {
  return withTransaction(async (tx) => {
    await tx.insert(newsReads).values({ newsId, accountId }).onConflictDoNothing();
  });
}

export async function getUnreadNewsCount(
  accountId: string,
  audienceFilter: "SEMUA" | "PRAJURIT" | "ADMIN" | "ALL" = "ALL",
  viewerRole?: string
): Promise<number> {
  const db = getDb();
  const conditions = [
    eq(news.isPublished, true),
    or(isNull(news.expiresAt), gte(news.expiresAt, new Date())),
  ];
  if (!isAdminRole(viewerRole)) conditions.push(ne(news.audience, "ADMIN"));
  if (audienceFilter !== "ALL") {
    conditions.push(eq(news.audience, audienceFilter));
  } else if (!isAdminRole(viewerRole)) {
    conditions.push(ne(news.audience, "ADMIN"));
  }

  const unread = await db
    .select({ count: count() })
    .from(news)
    .leftJoin(newsReads, and(eq(newsReads.newsId, news.id), eq(newsReads.accountId, accountId)))
    .where(and(...conditions, isNull(newsReads.id)));

  return unread[0]?.count ?? 0;
}
