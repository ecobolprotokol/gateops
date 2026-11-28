"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getActivityList, getActivityById, getActiveActivities, getDashboardStats, getRecentActivitiesForPersonnel, getRecentActivities, getActiveActivityByPersonnel } from "@/server/domain/activity";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import type { Activity } from "@/server/db/schema";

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
} = {}): Promise<{ data: (Activity & { personnel: { id: string; nama: string; nrp: string | null; pangkat: string | null; jabatan: string | null }; exitGate: { id: string; name: string }; returnGate?: { id: string; name: string } })[]; total: number } | { error: string }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };

  if (["PERSONEL", "PERSIT"].includes(session.account.role)) {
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

export async function getActivityByIdAction(id: string): Promise<(Activity & { personnel: { id: string; nama: string; nrp: string | null; pangkat: string | null; jabatan: string | null }; exitGate: { id: string; name: string }; returnGate?: { id: string; name: string } }) | null | { error: string }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };

  if (["PERSONEL", "PERSIT"].includes(session.account.role)) {
    requirePermission(session.account, "activity:read:own");
    return getActivityById(id, session.account.id);
  } else {
    requirePermission(session.account, "activity:read");
    return getActivityById(id);
  }
}

export async function getActiveActivitiesAction(): Promise<(Activity & { personnel: { id: string; nama: string; nrp: string | null; pangkat: string | null; jabatan: string | null; role: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT" }; exitGate: { id: string; name: string } })[] | { error: string }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "activity:read");

  return getActiveActivities();
}

export async function getDashboardStatsAction(): Promise<{ total: number; diDalam: number; diLuar: number; pendingApproval: number; persitTotal: number; persitDiDalam: number; persitDiLuar: number; persitPending: number } | { error: string }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "dashboard:read");

  return getDashboardStats();
}

export async function getRecentActivitiesAction(): Promise<(Activity & { personnel: { id: string; nama: string; nrp: string | null; role: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT" }; exitGate: { id: string; name: string }; type: "KELUAR" | "KEMBALI" })[] | { error: string }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  if (["PERSONEL", "PERSIT"].includes(session.account.role)) {
    requirePermission(session.account, "activity:read:own");
  } else {
    requirePermission(session.account, "dashboard:read");
  }

  return ["PERSONEL", "PERSIT"].includes(session.account.role)
    ? getRecentActivitiesForPersonnel(session.account.id)
    : getRecentActivities();
}

export async function getCurrentActivityAction(): Promise<(Activity & { personnel: { id: string; nama: string; nrp: string | null; pangkat: string | null; jabatan: string | null }; exitGate: { id: string; name: string } }) | null | { error: string }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  if (["PERSONEL", "PERSIT"].includes(session.account.role)) {
    requirePermission(session.account, "activity:read:own");
  } else {
    requirePermission(session.account, "dashboard:read");
  }

  return getActiveActivityByPersonnel(session.account.id);
}
export async function getCurrentAccountRoleAction() {
  const session = await getSession();
  if (!session) return null;
  return session.account.role;
}
