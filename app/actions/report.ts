"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getAuditLogs } from "@/server/audit";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type AuditAction } from "@/server/audit";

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

export async function getReportDataAction(filters: {
  dateFrom: string;
  dateTo: string;
  name?: string;
  nrp?: string;
  gateId?: string;
  tujuan?: string;
  status?: "ALL" | "AKTIF" | "SELESAI";
}) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "report:read");

  const { getActivityList } = await import("@/server/domain/activity");
  const result = await getActivityList({
    dateFrom: new Date(filters.dateFrom),
    dateTo: new Date(filters.dateTo),
    name: filters.name,
    nrp: filters.nrp,
    gateId: filters.gateId,
    tujuan: filters.tujuan,
    status: filters.status,
    page: 1,
    pageSize: 5001,
  });

  if (result.total > 5000 || result.data.length > 5000) {
    return { error: getErrorMessage(ERROR_CODES.REPORT_TOO_LARGE) };
  }

  const { getDashboardStats } = await import("@/server/domain/activity");
  const stats = await getDashboardStats();

  return { data: result.data, stats };
}