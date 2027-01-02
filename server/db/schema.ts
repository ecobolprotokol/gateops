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
  bigint,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createConnectSchema } from "./connect-schema";
import { createAuditSchema } from "./audit-schema";
import { createIdentitySchema } from "./identity-schema";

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

export const {
  roleEnum,
  approvalStatusEnum,
  accountStatusEnum,
  accounts,
  sessions,
  rateLimits,
  registrationLink,
} = createIdentitySchema();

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

export const { auditLogs } = createAuditSchema();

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
