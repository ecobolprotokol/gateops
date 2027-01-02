import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  pgEnum,
  check,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export function createConnectSchema(accounts: typeof import("./schema").accounts) {
  export const newsAudienceEnum = pgEnum("news_audience", ["SEMUA", "PRAJURIT", "ADMIN"]);

  export const news = pgTable(
    "news",
    {
      id: uuid("id").primaryKey().defaultRandom(),
      title: text("title").notNull(),
      excerpt: text("excerpt"),
      content: text("content").notNull(),
      category: text("category", { enum: ["BERITA", "PENGUMUMAN"] }).notNull().default("BERITA"),
      isPinned: boolean("is_pinned").notNull().default(false),
      audience: newsAudienceEnum("audience").notNull().default("SEMUA"),
      authorAccountId: uuid("author_account_id")
        .notNull()
        .references(() => accounts.id, { onDelete: "cascade" }),
      isPublished: boolean("is_published").notNull().default(false),
      publishedAt: timestamp("published_at", { withTimezone: true }),
      expiresAt: timestamp("expires_at", { withTimezone: true }),
      createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
      updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
      titleLength: check("news_title_length", sql`length(trim(${table.title})) BETWEEN 3 AND 200`),
      contentLength: check("news_content_length", sql`length(trim(${table.content})) BETWEEN 1 AND 5000`),
      excerptLength: check("news_excerpt_length", sql`${table.excerpt} IS NULL OR length(trim(${table.excerpt})) BETWEEN 1 AND 300`),
      publishConsistency: check(
        "news_publish_consistency",
        sql`(${table.isPublished} = true AND ${table.publishedAt} IS NOT NULL) OR (${table.isPublished} = false)`
      ),
      audienceCheck: check(
        "news_audience_check",
        sql`${table.audience} IN ('SEMUA', 'PRAJURIT', 'ADMIN')`
      ),
      createdAtIdx: index("news_created_at_idx").on(table.createdAt),
      publishedAtIdx: index("news_published_at_idx").on(table.publishedAt),
      authorIdx: index("news_author_idx").on(table.authorAccountId),
    })
  );

  export const newsMedia = pgTable("news_media", {
    newsId: uuid("news_id").notNull().references(() => news.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    mime: text("mime").notNull(),
    payload: text("payload").notNull(),
  }, t => ({ uniqueMedia: uniqueIndex("news_media_unique").on(t.newsId, t.kind) }));

  export const newsReads = pgTable(
    "news_reads",
    {
      id: uuid("id").primaryKey().defaultRandom(),
      newsId: uuid("news_id")
        .notNull()
        .references(() => news.id, { onDelete: "cascade" }),
      accountId: uuid("account_id")
        .notNull()
        .references(() => accounts.id, { onDelete: "cascade" }),
      readAt: timestamp("read_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
      newsAccountUnique: uniqueIndex("news_reads_news_account_unique").on(table.newsId, table.accountId),
      accountIdx: index("news_reads_account_idx").on(table.accountId),
      newsIdx: index("news_reads_news_idx").on(table.newsId),
    })
  );

  return { news, newsMedia, newsReads };
}
