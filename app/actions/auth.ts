"use server";

import { getSession, createSession, revokeSession, revokeAllSessions, clearSessionCookie, changePassword, forceChangePassword, resetPasswordByAdmin, verifyLogin } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { accounts, sessions } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword, generateTempPassword } from "@/server/auth/crypto";
import { createAuditLog } from "@/server/audit";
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

  const tempPassword = generateTempPassword();
  const newHash = await hashPassword(tempPassword);

  await getDb().update(accounts).set({ passwordHash: newHash, mustChangePassword: true, updatedAt: new Date() }).where(eq(accounts.id, accountId));
  await revokeAllSessions(accountId);

  await createAuditLog(session.account, "PASSWORD_RESET", "account", accountId, {});

  revalidatePath("/pengelolaan/akun");
  return { tempPassword };
}