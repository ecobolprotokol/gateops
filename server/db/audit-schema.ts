import { pgTable, bigint, timestamp, uuid, text, jsonb, index } from "drizzle-orm/pg-core";

export function createAuditSchema() {
  const auditLogs = pgTable(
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

  return { auditLogs };
}
