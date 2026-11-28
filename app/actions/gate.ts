"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { createGate, updateGate, regenerateQr, getGateList, getGateById, getActiveGates } from "@/server/domain/gate";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type GateInput } from "@/server/domain/gate";

export async function createGateAction(formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gate:create");

  const data = {
    name: formData.get("name") as string,
    location: formData.get("location") as string,
    status: (formData.get("status") as "AKTIF" | "NONAKTIF") || "AKTIF",
  };

  const result = await createGate(session.account, data as GateInput);
  if ("error" in result) return { error: result.error };

  revalidatePath("/pengelolaan/gate");
  return { success: true, qrToken: result.qrToken };
}

export async function createGateActionDirect(data: GateInput): Promise<{ error: string } | { success: true; qrToken: string }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gate:create");

  const result = await createGate(session.account, data);
  if (result && typeof result === 'object' && 'error' in result) return { error: result.error as string };

  revalidatePath("/pengelolaan/gate");
  return { success: true, qrToken: result.qrToken };
}

export async function updateGateAction(gateId: string, formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gate:update");

  const data = {
    name: formData.get("name") as string,
    location: formData.get("location") as string,
    status: formData.get("status") as "AKTIF" | "NONAKTIF" | undefined,
  };

  await updateGate(session.account, gateId, data as GateInput);

  revalidatePath("/pengelolaan/gate");
  return { success: true };
}

export async function regenerateQrAction(gateId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gate:update");

  const result = await regenerateQr(session.account, gateId);
  if ("error" in result) return { error: result.error };

  revalidatePath("/pengelolaan/gate");
  return { success: true, qrToken: result.qrToken };
}

export async function getGateListAction(filters: {
  search?: string;
  status?: "AKTIF" | "NONAKTIF" | "ALL";
  page?: number;
  pageSize?: number;
} = {}): Promise<{ data: { id: string; name: string; location: string; status: "AKTIF" | "NONAKTIF"; qrRegeneratedAt: Date; createdAt: Date; updatedAt: Date }[]; total: number } | { error: string }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gate:read");

  return getGateList(filters);
}

export async function getGateByIdAction(gateId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gate:read");

  return getGateById(gateId);
}

export async function getActiveGatesAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "gate:read");

  return getActiveGates();
}