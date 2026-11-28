"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getActivityList, getActivityById, getActiveActivities, getDashboardStats, getRecentActivitiesForPersonnel } from "@/server/domain/activity";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function getActivityListAction(filters: {
  dateFrom?: string;
  dateTo?: string;
  name?: string;
  nrp?: string;
  gateId?: string;
  tujuan?: string;
  status?: "ALL" | "AKTIF" | "SELESAI";
  personnelId?: string;
  page?: number;
  pageSize?: number;
} = {}) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };

  if (session.account.role === "PERSONEL") {
    requirePermission(session.account, "activity:read:own");
    filters.personnelId = session.account.id;
  } else {
    requirePermission(session.account, "activity:read");
  }

  const parsedFilters = {
    ...filters,
    dateFrom: filters.dateFrom ? new Date(filters.dateFrom) : undefined,
    dateTo: filters.dateTo ? new Date(filters.dateTo) : undefined,
  };

  return getActivityList(parsedFilters);
}

export async function getActivityByIdAction(id: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };

  if (session.account.role === "PERSONEL") {
    requirePermission(session.account, "activity:read:own");
    return getActivityById(id, session.account.id);
  } else {
    requirePermission(session.account, "activity:read");
    return getActivityById(id);
  }
}

export async function getActiveActivitiesAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "activity:read");

  return getActiveActivities();
}

export async function getDashboardStatsAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "dashboard:read");

  return getDashboardStats();
}

export async function getRecentActivitiesAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "dashboard:read");

  return getRecentActivitiesForPersonnel(session.account.id);
}