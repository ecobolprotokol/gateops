-- Revoke all sessions created before Passkey-only enforcement.
UPDATE "sessions" SET "revoked_at" = now() WHERE "revoked_at" IS NULL;
