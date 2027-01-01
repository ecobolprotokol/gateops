CREATE TABLE "passkey_recovery_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "token_hash" text NOT NULL UNIQUE,
  "created_by" uuid NOT NULL REFERENCES "accounts"("id") ON DELETE RESTRICT,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "expires_at" timestamptz NOT NULL,
  "used_at" timestamptz
);
CREATE INDEX "passkey_recovery_tokens_account_idx" ON "passkey_recovery_tokens" ("account_id");
CREATE INDEX "passkey_recovery_tokens_expiry_idx" ON "passkey_recovery_tokens" ("expires_at");
