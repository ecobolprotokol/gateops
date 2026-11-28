"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getAuditLogs, type AuditAction } from "@/server/audit";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function getAuditLogsAction(filters: {
  dateFrom?: string;
  dateTo?: string;
  actorUsername?: string;
  action?: AuditAction;
  page?: number;
  pageSize?: number;
} = {}) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "audit:read");

  const parsedFilters = {
    ...filters,
    dateFrom: filters.dateFrom ? new Date(filters.dateFrom) : undefined,
    dateTo: filters.dateTo ? new Date(filters.dateTo) : undefined,
  };

  return getAuditLogs(parsedFilters);
}