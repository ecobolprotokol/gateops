ALTER TABLE news ADD COLUMN category text NOT NULL DEFAULT 'BERITA' CHECK (category IN ('BERITA', 'PENGUMUMAN'));
--> statement-breakpoint
ALTER TABLE news ADD COLUMN is_pinned boolean NOT NULL DEFAULT false;
