"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { registerPersit, getPersitLinkList, getPersitAccountList, approvePersitLink, rejectPersitLink, deletePersitAccount, getPersitDashboard } from "@/server/domain/persit";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type PersitRegistrationInput } from "@/server/domain/persit";

export async function registerPersitAction(formData: FormData): Promise<{ error: string } | { success: true }> {
  const data = {
    nrp: formData.get("nrp") as string,
    nama: formData.get("nama") as string,
    username: formData.get("username") as string,
    password: formData.get("password") as string,
  };

  const result = await registerPersit(data as PersitRegistrationInput);
  if (result && typeof result === 'object' && 'error' in result) return { error: result.error as string };

  return { success: true };
}

export async function getPersitLinkListAction(filters: {
  status?: "MENUNGGU" | "DISETUJUI" | "DITOLAK" | "ALL";
  page?: number;
  pageSize?: number;
} = {}) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "persit:verify");

  return getPersitLinkList(filters);
}

export async function approvePersitLinkAction(persitAccountId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "persit:verify");

  await approvePersitLink(session.account, persitAccountId);

  revalidatePath("/keluarga/verifikasi");
  return { success: true };
}

export async function rejectPersitLinkAction(persitAccountId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "persit:verify");

  await rejectPersitLink(session.account, persitAccountId);

  revalidatePath("/keluarga/verifikasi");
  return { success: true };
}

export async function deletePersitAccountAction(persitAccountId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "persit:delete");

  await deletePersitAccount(session.account, persitAccountId);

  revalidatePath("/keluarga/verifikasi");
  return { success: true };
}

export async function getPersitDashboardAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "dashboard:read:family");

  return getPersitDashboard(session.account.id);
}

export async function getPersitAccountListAction(filters: {
  search?: string;
  status?: "AKTIF" | "NONAKTIF" | "ALL";
  page?: number;
  pageSize?: number;
} = {}) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "persit:verify");
  return getPersitAccountList(filters);
}
