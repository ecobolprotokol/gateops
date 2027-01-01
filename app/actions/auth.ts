"use server";

import { getSession, revokeSession, clearSessionCookie } from "@/server/auth/session";
import { startPasskeyRecovery } from "@/server/domain/account";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { redirect } from "next/navigation";

export async function logoutAction() {
  const session = await getSession();
  if (session) await revokeSession(session.session.id);
  await clearSessionCookie();
  revalidatePath("/login");
  redirect("/login");
}

export async function redirectAfterPasskeyLogin() {
  const current = await getSession();
  if (!current) redirect("/login");
  switch (current.account.role) {
    case "SUPER_ADMIN":
    case "KOMANDAN": redirect("/komando");
    case "PERSONEL": redirect("/beranda");
    case "PERSIT": redirect("/keluarga");
    default: redirect("/login");
  }
}

export async function startPasskeyRecoveryAction(accountId: string) {
  const session = await getSession();
  if (!session || session.account.role !== "SUPER_ADMIN" || session.account.mustChangePassword) {
    return { error: getErrorMessage(ERROR_CODES.FORBIDDEN) };
  }
  try {
    const result = await startPasskeyRecovery(session.account, accountId);
    revalidatePath("/pengelolaan/akun");
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("FORBIDDEN:")) return { error: message.slice(10) };
    if (message.startsWith("VALIDATION_FAILED:")) return { error: message.slice(18) };
    if (message.startsWith("NOT_FOUND:")) return { error: message.slice(10) };
    return { error: "Pemulihan Passkey gagal." };
  }
}
