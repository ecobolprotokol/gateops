"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { reportGps, getGpsList, getGpsForPersonnel, deleteGpsOnReturn } from "@/server/domain/gps";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type GpsReportInput } from "@/server/domain/gps";

export async function reportGpsAction(input: GpsReportInput) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gps:report");

  await reportGps(session.account.id, input);
  return { success: true };
}

export async function getGpsListAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gps:read");

  return getGpsList();
}

export async function getGpsForPersonnelAction(personnelId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gps:read");

  return getGpsForPersonnel(personnelId);
}

export async function deleteGpsOnReturnAction(personnelId: string) {
  await deleteGpsOnReturn(personnelId);
  return { success: true };
}