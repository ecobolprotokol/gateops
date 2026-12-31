-- Add news (berita dan pengumuman) tables.
-- news: berita/pengumuman yang dipublikasikan oleh admin (SUPER_ADMIN, KOMANDAN).
-- news_reads: menandai berita yang sudah dibaca oleh masing-masing personel.

CREATE TYPE news_audience AS ENUM ('SEMUA', 'PRAJURIT', 'ADMIN');
--> statement-breakpoint

CREATE TABLE news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  excerpt TEXT,
  content TEXT NOT NULL,
  audience news_audience NOT NULL DEFAULT 'SEMUA',
  author_account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE news_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  news_id UUID NOT NULL REFERENCES news(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  read_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (news_id, account_id)
);
--> statement-breakpoint

CREATE INDEX news_created_at_idx ON news(created_at);
--> statement-breakpoint
CREATE INDEX news_published_at_idx ON news(published_at);
--> statement-breakpoint
CREATE INDEX news_author_idx ON news(author_account_id);
--> statement-breakpoint
CREATE INDEX news_reads_account_idx ON news_reads(account_id);
--> statement-breakpoint
CREATE INDEX news_reads_news_idx ON news_reads(news_id);
--> statement-breakpoint

DO $$ BEGIN ALTER TABLE news ADD CONSTRAINT news_title_length CHECK (length(trim(title)) BETWEEN 3 AND 200); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE news ADD CONSTRAINT news_content_length CHECK (length(trim(content)) BETWEEN 1 AND 5000); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE news ADD CONSTRAINT news_excerpt_length CHECK (excerpt IS NULL OR length(trim(excerpt)) BETWEEN 1 AND 300); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE news ADD CONSTRAINT news_publish_consistency CHECK ((is_published = true AND published_at IS NOT NULL) OR (is_published = false)); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
