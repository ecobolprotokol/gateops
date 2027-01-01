"use server";

import { getSession, createSession, revokeSession, clearSessionCookie, changePassword, forceChangePassword, verifyLogin } from "@/server/auth/session";
import { resetAccountPassword, startPasskeyRecovery } from "@/server/domain/account";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export async function loginAction(formData: FormData) {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  
  // Get client IP from headers
  const headersList = await headers();
  // Use only the reverse-proxy supplied client address. x-forwarded-for is
  // client-controlled unless every proxy hop is explicitly trusted.
  const ip = headersList.get("x-real-ip") || undefined;

  if (!username || !password) {
    return { error: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) };
  }

  const result = await verifyLogin(username, password, ip);

  if (!result || result.error || !result.account) {
    return { error: result?.error || getErrorMessage(ERROR_CODES.INVALID_QR) };
  }

  await createSession(result.account.id);

  return {
    role: result.account.role,
    mustChangePassword: result.account.mustChangePassword,
  };
}

export async function logoutAction() {
  const session = await getSession();
  if (session) {
    await revokeSession(session.session.id);
  }
  await clearSessionCookie();
  revalidatePath("/login");
  redirect("/login");
}

export async function changePasswordAction(formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };

  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Semua field wajib diisi." };
  }

  if (newPassword !== confirmPassword) {
    return { error: "Konfirmasi password tidak cocok." };
  }

  if (currentPassword === newPassword) {
    return { error: "Password baru harus berbeda dari password lama." };
  }

  const result = await changePassword(session.account.id, currentPassword, newPassword, session.session.id);
  if (!result.success) return { error: result.error };

  revalidatePath("/pengaturan");
  return { success: true };
}

export async function forceChangePasswordAction(formData: FormData) {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };

  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Semua field wajib diisi." };
  }

  if (newPassword !== confirmPassword) {
    return { error: "Konfirmasi password tidak cocok." };
  }

  if (!session.account.mustChangePassword) {
    return { error: getErrorMessage(ERROR_CODES.FORBIDDEN) };
  }

  const result = await forceChangePassword(session.account.id, currentPassword, newPassword, session.session.id);
  if (!result.success) return { error: result.error };

  revalidatePath("/ganti-password");
  return { success: true };
}

export async function resetPasswordByAdminAction(accountId: string) {
  const session = await getSession();
  if (!session || session.account.role !== "SUPER_ADMIN") {
    return { error: getErrorMessage(ERROR_CODES.FORBIDDEN) };
  }

  const { tempPassword } = await resetAccountPassword(session.account, accountId);

  revalidatePath("/pengelolaan/akun");
  return { tempPassword };
}

export async function redirectAfterPasskeyLogin() {
  const current = await getSession();
  if (!current) redirect("/login");
  if (current.account.mustChangePassword) redirect("/ganti-password");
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
