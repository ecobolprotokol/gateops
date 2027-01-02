import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  pgEnum,
  check,
  uniqueIndex,
  index,
  smallint,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export function createIdentitySchema() {
  const roleEnum = pgEnum("role", [
    "SUPER_ADMIN",
    "KOMANDAN",
    "PERSONEL",
    "PERSIT",
  ]);
  
  const approvalStatusEnum = pgEnum("approval_status", [
    "MENUNGGU",
    "DISETUJUI",
  ]);
  
  const accountStatusEnum = pgEnum("status", ["AKTIF", "NONAKTIF"]);

  const accounts = pgTable(
    "accounts",
    {
      id: uuid("id").primaryKey().defaultRandom(),
      role: roleEnum("role").notNull(),
      username: text("username").notNull().unique(),
      passwordHash: text("password_hash").notNull(),
      nama: text("nama").notNull(),
      nrp: text("nrp"),
      pangkat: text("pangkat"),
      jabatan: text("jabatan"),
      approvalStatus: approvalStatusEnum("approval_status").notNull().default("DISETUJUI"),
      status: accountStatusEnum("status").notNull().default("AKTIF"),
      mustChangePassword: boolean("must_change_password").notNull().default(false),
      passkeyRequired: boolean("passkey_required").notNull().default(false),
      failedLoginCount: integer("failed_login_count").notNull().default(0),
      lockedUntil: timestamp("locked_until", { withTimezone: true }),
      createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
      updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
      usernameFormat: check("username_format", sql`${table.username} ~ '^[a-z][a-z0-9._]{2,31}$'`),
      nrpFormat: check("nrp_format", sql`${table.nrp} IS NULL OR ${table.nrp} ~ '^[0-9]{6,12}$'`),
      namaLength: check("nama_length", sql`length(${table.nama}) BETWEEN 3 AND 100`),
      pangkatLength: check("pangkat_length", sql`${table.pangkat} IS NULL OR length(${table.pangkat}) BETWEEN 1 AND 100`),
      jabatanLength: check("jabatan_length", sql`${table.jabatan} IS NULL OR length(${table.jabatan}) BETWEEN 1 AND 100`),
      nrpUnique: uniqueIndex("accounts_nrp_unique").on(table.nrp).where(sql`${table.nrp} IS NOT NULL`),
    })
  );
  
  const sessions = pgTable(
    "sessions",
    {
      id: uuid("id").primaryKey().defaultRandom(),
      accountId: uuid("account_id")
        .notNull()
        .references(() => accounts.id, { onDelete: "cascade" }),
      tokenHash: text("token_hash").notNull().unique(),
      createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
      lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
      expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
      revokedAt: timestamp("revoked_at", { withTimezone: true }),
    },
    (table) => ({
      accountIdIdx: index("sessions_account_id_idx").on(table.accountId),
    })
  );
  
  const rateLimits = pgTable(
    "rate_limits",
    {
      id: uuid("id").primaryKey().defaultRandom(),
      key: text("key").notNull(),
      count: integer("count").notNull().default(1),
      windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
      expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    },
    (table) => ({
      keyIdx: uniqueIndex("rate_limits_key_idx").on(table.key),
      expiresAtIdx: index("rate_limits_expires_at_idx").on(table.expiresAt),
    })
  );
  
  const registrationLink = pgTable("registration_link", {
    id: smallint("id").primaryKey().default(1),
    tokenHash: text("token_hash"),
    isEnabled: boolean("is_enabled").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  });

  return {
    roleEnum,
    approvalStatusEnum,
    accountStatusEnum,
    accounts,
    sessions,
    rateLimits,
    registrationLink,
  };
}
