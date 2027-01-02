import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  bigint,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export function createPasskeySchema(accounts: typeof import("./schema").accounts) {
  const passkeys = pgTable("passkeys", {
    id: text("id").primaryKey(),
    accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
    publicKey: text("public_key").notNull(),
    counter: bigint("counter", { mode: "number" }).notNull().default(0),
    transports: text("transports").array().notNull().default(sql`ARRAY[]::text[]`),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  }, t => ({ accountIdx: index("passkeys_account_idx").on(t.accountId) }));

  const authChallenges = pgTable("auth_challenges", {
    id: uuid("id").primaryKey().defaultRandom(),
    challenge: text("challenge").notNull(),
    purpose: text("purpose", { enum: ["registration", "authentication"] }).notNull(),
    accountId: uuid("account_id").references(() => accounts.id, { onDelete: "cascade" }),
    bindingHash: text("binding_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  }, t => ({ expiryIdx: index("auth_challenges_expiry_idx").on(t.expiresAt) }));

  const passkeyRecoveryTokens = pgTable("passkey_recovery_tokens", {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    createdBy: uuid("created_by").notNull().references(() => accounts.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
  }, t => ({
    accountIdx: index("passkey_recovery_tokens_account_idx").on(t.accountId),
    expiryIdx: index("passkey_recovery_tokens_expiry_idx").on(t.expiresAt),
  }));

  return { passkeys, authChallenges, passkeyRecoveryTokens };
}
