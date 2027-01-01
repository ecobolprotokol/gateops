// import "server-only"; // Temporarily disabled for test compatibility

import { sql, desc } from "drizzle-orm";
import { getDb } from "../db";
import { auditLogs, type AuditLog } from "../db/schema";
import { type Account } from "../db/schema";

export type AuditAction =
  | "ACCOUNT_CREATED"
  | "ACCOUNT_UPDATED"
  | "ACCOUNT_STATUS_CHANGED"
  | "PASSWORD_CHANGED"
  | "PASSWORD_RESET"
  | "PASSKEY_REVOKED"
  | "PASSKEY_RECOVERY_STARTED"
  | "PASSKEY_RECOVERY_COMPLETED"
  | "PASSKEY_POLICY_CHANGED"
  | "PERSONNEL_REGISTERED"
  | "PERSONNEL_APPROVED"
  | "PERSONNEL_REJECTED"
  | "PERSONNEL_CREATED"
  | "PERSONNEL_IMPORTED"
  | "PERSONNEL_UPDATED"
  | "PERSONNEL_DELETED"
  | "REGISTRATION_LINK_UPDATED"
  | "GATE_CREATED"
  | "GATE_UPDATED"
  | "GATE_QR_REGENERATED"
  | "PERSIT_REGISTERED"
  | "PERSIT_APPROVED"
  | "PERSIT_REJECTED"
  | "PERSIT_ACCOUNT_DELETED"
  | "ATTENDANCE_EXIT"
  | "ATTENDANCE_RETURN"
  | "NEWS_CREATED"
  | "NEWS_UPDATED"
  | "NEWS_DELETED"
  | "NEWS_PUBLISHED"
  | "NEWS_UNPUBLISHED";

export type AuditObjectType =
  | "account"
  | "personnel"
  | "gate"
  | "persit_link"
  | "activity"
  | "registration_link"
  | "news";

export interface AuditMetadata {
  revokedPasskeyCount?: number;
  required?: boolean;
  previous?: boolean;
  changedFields?: string[];
  statusBefore?: string;
  statusAfter?: string;
  gateId?: string;
  activityId?: string;
  reason?: string;
  source?: string;
  successCount?: number;
  skippedCount?: number;
  requestedNrp?: string;
  action?: string;
  title?: string;
}

export async function createAuditLog(
  actor: Account | null,
  action: AuditAction,
  objectType: AuditObjectType,
  objectId: string | null,
  metadata: AuditMetadata = {}
): Promise<void> {
  await getDb().insert(auditLogs).values({
    actorAccountId: actor?.id ?? null,
    actorRole: actor?.role ?? null,
    actorUsername: actor?.username ?? null,
    action,
    objectType,
    objectId,
    metadata,
  });
}

export async function createAuditLogInTransaction(
  tx: ReturnType<typeof getDb>,
  actor: Account | null,
  action: AuditAction,
  objectType: AuditObjectType,
  objectId: string | null,
  metadata: AuditMetadata = {}
): Promise<void> {
  await tx.insert(auditLogs).values({
    actorAccountId: actor?.id ?? null,
    actorRole: actor?.role ?? null,
    actorUsername: actor?.username ?? null,
    action,
    objectType,
    objectId,
    metadata,
  });
}

export async function getAuditLogs(
  filters: {
    dateFrom?: Date;
    dateTo?: Date;
    actorUsername?: string;
    action?: AuditAction;
    page?: number;
    pageSize?: number;
  } = {}
): Promise<{ logs: AuditLog[]; total: number }> {
  const { dateFrom, dateTo, actorUsername, action, page = 1, pageSize = 25 } = filters;
  const db = getDb();

  const conditions = [];
  if (dateFrom) conditions.push(sql`${auditLogs.occurredAt} >= ${dateFrom}`);
  if (dateTo) conditions.push(sql`${auditLogs.occurredAt} <= ${dateTo}`);
  if (actorUsername) conditions.push(sql`${auditLogs.actorUsername} ILIKE ${`%${actorUsername}%`}`);
  if (action) conditions.push(sql`${auditLogs.action} = ${action}`);

  const whereClause = conditions.length > 0 ? sql`WHERE ${sql.join(conditions, sql` AND `)}` : sql``;

  const countResult = await db.execute(sql`SELECT COUNT(*) FROM ${auditLogs} ${whereClause}`);
  const total = Number(countResult.rows[0]?.count ?? 0);

  const logsResult = await db.execute(sql`
    SELECT * FROM ${auditLogs}
    ${whereClause}
    ORDER BY ${auditLogs.occurredAt} DESC
    LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
  `);

  return { logs: logsResult.rows as AuditLog[], total };
}