"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { createAccount, updateAccount, changeAccountStatus, resetAccountPassword, getAccountList, getAccountById, setAccountPasskeyPolicy } from "@/server/domain/account";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type AccountInput } from "@/server/domain/account";

export async function createAccountAction(formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "account:create");

  const data = {
    nama: formData.get("nama") as string,
    username: formData.get("username") as string,
    password: formData.get("password") as string,
    role: formData.get("role") as "SUPER_ADMIN" | "KOMANDAN",
    nrp: formData.get("nrp") as string | undefined,
    pangkat: formData.get("pangkat") as string | undefined,
    jabatan: formData.get("jabatan") as string | undefined,
  };

  await createAccount(session.account, data as AccountInput);

  revalidatePath("/pengelolaan/akun");
  return { success: true };
}

export async function createAccountActionDirect(data: AccountInput) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "account:create");

  await createAccount(session.account, data);

  revalidatePath("/pengelolaan/akun");
  return { success: true };
}

export async function updateAccountAction(accountId: string, formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "account:update");

  const data = {
    nama: formData.get("nama") as string,
    username: formData.get("username") as string,
    pangkat: formData.get("pangkat") as string | undefined,
    jabatan: formData.get("jabatan") as string | undefined,
  };

  await updateAccount(session.account, accountId, data);

  revalidatePath("/pengelolaan/akun");
  return { success: true };
}

export async function changeAccountStatusAction(accountId: string, status: "AKTIF" | "NONAKTIF") {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "account:update");

  await changeAccountStatus(session.account, accountId, status);

  revalidatePath("/pengelolaan/akun");
  return { success: true };
}

export async function resetAccountPasswordAction(accountId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "account:reset_password");

  const result = await resetAccountPassword(session.account, accountId);
  if ("error" in result) return { error: result.error };

  revalidatePath("/pengelolaan/akun");
  return { tempPassword: result.tempPassword };
}

export async function setAccountPasskeyPolicyAction(accountId: string, required: boolean) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  if (session.account.role !== "SUPER_ADMIN" || session.account.mustChangePassword) {
    return { error: getErrorMessage(ERROR_CODES.FORBIDDEN) };
  }
  if (typeof required !== "boolean" || !/^[0-9a-f-]{36}$/i.test(accountId)) {
    return { error: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) };
  }
  try {
    const result = await setAccountPasskeyPolicy(session.account, accountId, required);
    revalidatePath("/pengelolaan/akun");
    revalidatePath(`/pengelolaan/akun/${accountId}`);
    return { success: true, ...result };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Gagal mengubah kebijakan Passkey." };
  }
}

export async function getAccountListAction(filters: {
  search?: string;
  role?: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT" | "ALL";
  status?: "AKTIF" | "NONAKTIF" | "ALL";
  page?: number;
  pageSize?: number;
} = {}) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "account:read");

  return getAccountList(filters);
}

export async function getAccountByIdAction(accountId: string) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "account:read");

  return getAccountById(accountId);
}