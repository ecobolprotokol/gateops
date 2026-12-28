"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { createPersonnel, updatePersonnel, deletePersonnel, getPersonnelList, getPendingRegistrations, approveRegistration, rejectRegistration, createPersonnelFromCsv } from "@/server/domain/personnel";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type PersonnelInput, personnelSchema, getPersonnelById } from "@/server/domain/personnel";

export async function createPersonnelAction(formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:create");

  const data = {
    nrp: formData.get("nrp") as string,
    nama: formData.get("nama") as string,
    pangkat: formData.get("pangkat") as string,
    jabatan: formData.get("jabatan") as string,
    username: formData.get("username") as string,
    password: formData.get("password") as string,
  };

  const parsed = personnelSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || getErrorMessage(ERROR_CODES.VALIDATION_FAILED) };
  const result = await createPersonnel(session.account, parsed.data);
  if ("error" in result) return { error: result.error };

  revalidatePath("/personel");
  revalidatePath("/komando");
  return { success: true };
}

export async function createPersonnelActionDirect(data: PersonnelInput): Promise<{ error: string } | { success: true }> {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:create");

  const parsed = personnelSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || getErrorMessage(ERROR_CODES.VALIDATION_FAILED) };
  const result = await createPersonnel(session.account, parsed.data);
  if (result && typeof result === 'object' && 'error' in result) return { error: result.error as string };

  revalidatePath("/personel");
  revalidatePath("/komando");
  return { success: true };
}

export async function updatePersonnelAction(personnelId: string, formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:update");

  const data = {
    nama: formData.get("nama") as string,
    pangkat: formData.get("pangkat") as string,
    jabatan: formData.get("jabatan") as string,
    username: formData.get("username") as string,
  };

  const result = await updatePersonnel(session.account, personnelId, data);
  if ("error" in result) return { error: result.error };

  revalidatePath("/personel");
  revalidatePath("/komando");
  return { success: true };
}

export async function deletePersonnelAction(personnelId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:delete");

  await deletePersonnel(session.account, personnelId);

  revalidatePath("/personel");
  revalidatePath("/komando");
  return { success: true };
}

export async function getPersonnelByIdAction(personnelId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:read");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(personnelId)) {
    return { error: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) };
  }
  return getPersonnelById(personnelId);
}

export async function getPersonnelListAction(filters: {
  search?: string;
  status?: "AKTIF" | "NONAKTIF" | "MENUNGGU" | "ALL";
  page?: number;
  pageSize?: number;
} = {}) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:read");

  return getPersonnelList(filters);
}

export async function getPendingRegistrationsAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  if (session.account.role === "KOMANDAN") {
    requirePermission(session.account, "personnel:read");
  } else {
    requirePermission(session.account, "personnel:approve");
  }

  return getPendingRegistrations();
}

export async function approveRegistrationAction(personnelId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:approve");

  await approveRegistration(session.account, personnelId);

  revalidatePath("/pengelolaan/pendaftaran");
  revalidatePath("/personel");
  revalidatePath("/komando");
  return { success: true };
}

export async function rejectRegistrationAction(personnelId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:approve");

  await rejectRegistration(session.account, personnelId);

  revalidatePath("/pengelolaan/pendaftaran");
  return { success: true };
}

export async function importPersonnelCsvAction(rows: PersonnelInput[]) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "personnel:create");

  const result = await createPersonnelFromCsv(session.account, rows);

  revalidatePath("/personel");
  revalidatePath("/komando");
  return result;
}