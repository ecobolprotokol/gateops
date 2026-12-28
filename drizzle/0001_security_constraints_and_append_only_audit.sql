-- Restore the 12 CHECK constraints defined in server/db/schema.ts.
DO $$ BEGIN ALTER TABLE accounts ADD CONSTRAINT username_format CHECK (username ~ '^[a-z][a-z0-9._]{2,31}$'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE accounts ADD CONSTRAINT nrp_format CHECK (nrp IS NULL OR nrp ~ '^[0-9]{6,12}$'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE accounts ADD CONSTRAINT nama_length CHECK (length(nama) BETWEEN 3 AND 100); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE accounts ADD CONSTRAINT pangkat_length CHECK (pangkat IS NULL OR length(pangkat) BETWEEN 1 AND 100); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE accounts ADD CONSTRAINT jabatan_length CHECK (jabatan IS NULL OR length(jabatan) BETWEEN 1 AND 100); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE gates ADD CONSTRAINT gate_name_length CHECK (length(name) BETWEEN 3 AND 100); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE gates ADD CONSTRAINT gate_location_length CHECK (length(location) BETWEEN 1 AND 200); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE activities ADD CONSTRAINT tujuan_length CHECK (length(trim(tujuan)) BETWEEN 1 AND 150); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE activities ADD CONSTRAINT keperluan_length CHECK (length(trim(keperluan)) BETWEEN 1 AND 255); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE activities ADD CONSTRAINT activity_status_consistency CHECK ((status = 'AKTIF' AND return_at IS NULL AND return_gate_id IS NULL AND duration_seconds IS NULL) OR (status = 'SELESAI' AND return_at IS NOT NULL AND return_gate_id IS NOT NULL AND duration_seconds IS NOT NULL AND return_at >= exit_at)); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE persit_links ADD CONSTRAINT requested_nrp_format CHECK (requested_nrp ~ '^[0-9]{6,12}$'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE persit_links ADD CONSTRAINT persit_link_status_consistency CHECK ((status = 'DISETUJUI' AND personnel_account_id IS NOT NULL) OR (status IN ('MENUNGGU', 'DITOLAK') AND personnel_account_id IS NULL)); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
-- Coordinates must be either both present and in range, or both absent.
DO $$ BEGIN ALTER TABLE gps_locations ADD CONSTRAINT gps_coordinates_valid CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only; UPDATE, DELETE, and TRUNCATE are prohibited';
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS audit_logs_no_mutation ON audit_logs;
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_mutation BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
--> statement-breakpoint
DROP TRIGGER IF EXISTS audit_logs_no_truncate ON audit_logs;
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_truncate BEFORE TRUNCATE ON audit_logs FOR EACH STATEMENT EXECUTE FUNCTION prevent_audit_log_mutation();
