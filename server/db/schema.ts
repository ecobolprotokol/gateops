// import "server-only"; // Temporarily disabled for test compatibility

import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  pgEnum,
  numeric,
  primaryKey,
  uniqueIndex,
  check,
  smallint,
  bigint,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createConnectSchema } from "./connect-schema";

export const roleEnum = pgEnum("role", [
  "SUPER_ADMIN",
  "KOMANDAN",
  "PERSONEL",
  "PERSIT",
]);

export const approvalStatusEnum = pgEnum("approval_status", [
  "MENUNGGU",
  "DISETUJUI",
]);

export const accountStatusEnum = pgEnum("status", ["AKTIF", "NONAKTIF"]);

export const gateStatusEnum = pgEnum("gate_status", ["AKTIF", "NONAKTIF"]);

export const activityStatusEnum = pgEnum("activity_status", [
  "AKTIF",
  "SELESAI",
]);

export const permissionStateEnum = pgEnum("permission_state", [
  "GRANTED",
  "DENIED",
]);

export const persitLinkStatusEnum = pgEnum("persit_link_status", [
  "MENUNGGU",
  "DISETUJUI",
  "DITOLAK",
]);

export const accounts = pgTable(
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

export const sessions = pgTable(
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

export const rateLimits = pgTable(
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

export const registrationLink = pgTable("registration_link", {
  id: smallint("id").primaryKey().default(1),
  tokenHash: text("token_hash"),
  isEnabled: boolean("is_enabled").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const gates = pgTable(
  "gates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    location: text("location").notNull(),
    status: gateStatusEnum("status").notNull().default("AKTIF"),
    qrTokenHash: text("qr_token_hash").notNull().unique(),
    qrRegeneratedAt: timestamp("qr_regenerated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    nameLength: check("gate_name_length", sql`length(${table.name}) BETWEEN 3 AND 100`),
    locationLength: check("gate_location_length", sql`length(${table.location}) BETWEEN 1 AND 200`),
  })
);

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    personnelAccountId: uuid("personnel_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    exitGateId: uuid("exit_gate_id")
      .notNull()
      .references(() => gates.id, { onDelete: "restrict" }),
    returnGateId: uuid("return_gate_id").references(() => gates.id, { onDelete: "restrict" }),
    exitAt: timestamp("exit_at", { withTimezone: true }).notNull(),
    returnAt: timestamp("return_at", { withTimezone: true }),
    tujuan: text("tujuan").notNull(),
    keperluan: text("keperluan").notNull(),
    status: activityStatusEnum("status").notNull().default("AKTIF"),
    durationSeconds: integer("duration_seconds"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tujuanLength: check("tujuan_length", sql`length(trim(${table.tujuan})) BETWEEN 1 AND 150`),
    keperluanLength: check("keperluan_length", sql`length(trim(${table.keperluan})) BETWEEN 1 AND 255`),
    statusConsistency: check(
      "activity_status_consistency",
      sql`(${table.status} = 'AKTIF' AND ${table.returnAt} IS NULL AND ${table.returnGateId} IS NULL AND ${table.durationSeconds} IS NULL) OR (${table.status} = 'SELESAI' AND ${table.returnAt} IS NOT NULL AND ${table.returnGateId} IS NOT NULL AND ${table.durationSeconds} IS NOT NULL AND ${table.returnAt} >= ${table.exitAt})`
    ),
    activeUnique: uniqueIndex("activities_active_unique").on(table.personnelAccountId).where(sql`${table.status} = 'AKTIF'`),
    personnelIdx: index("activities_personnel_idx").on(table.personnelAccountId),
    exitAtIdx: index("activities_exit_at_idx").on(table.exitAt),
  })
);

export const gpsLocations = pgTable("gps_locations", {
  personnelAccountId: uuid("personnel_account_id")
    .primaryKey()
    .references(() => accounts.id, { onDelete: "cascade" }),
  latitude: numeric("latitude", { precision: 9, scale: 6 }),
  longitude: numeric("longitude", { precision: 9, scale: 6 }),
  permissionState: permissionStateEnum("permission_state").notNull(),
  gpsUpdatedAt: timestamp("gps_updated_at", { withTimezone: true }).notNull(),
});

export const persitLinks = pgTable(
  "persit_links",
  {
    persitAccountId: uuid("persit_account_id")
      .primaryKey()
      .references(() => accounts.id, { onDelete: "cascade" }),
    requestedNrp: text("requested_nrp").notNull(),
    personnelAccountId: uuid("personnel_account_id").references(() => accounts.id, { onDelete: "cascade" }),
    status: persitLinkStatusEnum("status").notNull().default("MENUNGGU"),
    reviewedBy: uuid("reviewed_by").references(() => accounts.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    requestedNrpFormat: check("requested_nrp_format", sql`${table.requestedNrp} ~ '^[0-9]{6,12}$'`),
    statusConsistency: check(
      "persit_link_status_consistency",
      sql`(${table.status} = 'DISETUJUI' AND ${table.personnelAccountId} IS NOT NULL) OR (${table.status} IN ('MENUNGGU', 'DITOLAK') AND ${table.personnelAccountId} IS NULL)`
    ),
    requestedNrpIdx: index("persit_links_requested_nrp_idx").on(table.requestedNrp),
  })
);

export const { newsAudienceEnum, news, newsMedia, newsReads } = createConnectSchema(accounts);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    actorAccountId: uuid("actor_account_id"),
    actorRole: text("actor_role"),
    actorUsername: text("actor_username"),
    action: text("action").notNull(),
    objectType: text("object_type").notNull(),
    objectId: text("object_id"),
    metadata: jsonb("metadata").notNull().default({}),
  },
  (table) => ({
    occurredAtIdx: index("audit_logs_occurred_at_idx").on(table.occurredAt),
    actorIdx: index("audit_logs_actor_idx").on(table.actorAccountId),
  })
);

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type RateLimit = typeof rateLimits.$inferSelect;
export type NewRateLimit = typeof rateLimits.$inferInsert;
export type RegistrationLink = typeof registrationLink.$inferSelect;
export type Gate = typeof gates.$inferSelect;
export type NewGate = typeof gates.$inferInsert;
export type Activity = typeof activities.$inferSelect;
export type NewActivity = typeof activities.$inferInsert;
export type GpsLocation = typeof gpsLocations.$inferSelect;
export type NewGpsLocation = typeof gpsLocations.$inferInsert;
export type PersitLink = typeof persitLinks.$inferSelect;
export type NewPersitLink = typeof persitLinks.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type News = typeof news.$inferSelect;
export type NewNews = typeof news.$inferInsert;
export type NewsRead = typeof newsReads.$inferSelect;
export type NewNewsRead = typeof newsReads.$inferInsert;
export const passkeys = pgTable("passkeys", {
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

export const authChallenges = pgTable("auth_challenges", {
  id: uuid("id").primaryKey().defaultRandom(),
  challenge: text("challenge").notNull(),
  purpose: text("purpose", { enum: ["registration", "authentication"] }).notNull(),
  accountId: uuid("account_id").references(() => accounts.id, { onDelete: "cascade" }),
  bindingHash: text("binding_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, t => ({ expiryIdx: index("auth_challenges_expiry_idx").on(t.expiresAt) }));


export const passkeyRecoveryTokens = pgTable("passkey_recovery_tokens", {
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
