CREATE TABLE "news_media" ("news_id" uuid NOT NULL REFERENCES "news"("id") ON DELETE CASCADE, "kind" text NOT NULL CHECK ("kind" IN ('cover','attachment')), "mime" text NOT NULL, "payload" text NOT NULL CHECK (length("payload") <= 2796204));
--> statement-breakpoint
CREATE UNIQUE INDEX "news_media_unique" ON "news_media" ("news_id","kind");
