CREATE TABLE "passkeys" (
"id" text PRIMARY KEY, "account_id" uuid NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
"public_key" text NOT NULL, "counter" bigint NOT NULL DEFAULT 0,
"transports" text[] NOT NULL DEFAULT ARRAY[]::text[], "device_type" text NOT NULL,
"backed_up" boolean NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), "last_used_at" timestamptz
);
--> statement-breakpoint
CREATE INDEX "passkeys_account_idx" ON "passkeys" ("account_id");
--> statement-breakpoint
CREATE TABLE "auth_challenges" (
"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "challenge" text NOT NULL,
"purpose" text NOT NULL, "account_id" uuid REFERENCES "accounts"("id") ON DELETE CASCADE,
"binding_hash" text NOT NULL, "expires_at" timestamptz NOT NULL
);
--> statement-breakpoint
CREATE INDEX "auth_challenges_expiry_idx" ON "auth_challenges" ("expires_at");
