"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getRegistrationLink, enableRegistrationLink, disableRegistrationLink, regenerateRegistrationLink, validateRegistrationToken } from "@/server/domain/registration";
import { registerPersonnel, type PersonnelInput } from "@/server/domain/personnel";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { personnelSchema } from "@/server/domain/personnel";
import { z } from "zod";

export async function getRegistrationLinkAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "registration:read");

  return getRegistrationLink();
}

export async function enableRegistrationLinkAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "registration:update");

  const result = await enableRegistrationLink(session.account);
  if ("error" in result) return { error: result.error };

  revalidatePath("/pengelolaan/pendaftaran");
  return { token: result.token };
}

export async function disableRegistrationLinkAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "registration:update");

  await disableRegistrationLink(session.account);

  revalidatePath("/pengelolaan/pendaftaran");
  return { success: true };
}

export async function regenerateRegistrationLinkAction() {
  const session = await getSession();
  if (!session) return { error: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) };
  requirePermission(session.account, "registration:update");

  const result = await regenerateRegistrationLink(session.account);
  if ("error" in result) return { error: result.error };

  revalidatePath("/pengelolaan/pendaftaran");
  return { token: result.token };
}

export async function validateRegistrationTokenAction(token: string) {
  const parsed = z.string().min(32).max(256).safeParse(token);
  if (!parsed.success) return false;
  return validateRegistrationToken(parsed.data);
}

export async function registerPersonnelAction(token: string, data: PersonnelInput) {
  const tokenResult = z.string().min(32).max(256).safeParse(token);
  const inputResult = personnelSchema.safeParse(data);
  if (!tokenResult.success || !inputResult.success) {
    return { error: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) };
  }
  const active = await validateRegistrationToken(tokenResult.data);
  if (!active) return { error: getErrorMessage(ERROR_CODES.FORBIDDEN) };
  try {
    return await registerPersonnel(inputResult.data);
  } catch (error) {
    return { error: error instanceof Error ? error.message : getErrorMessage(ERROR_CODES.VALIDATION_FAILED) };
  }
}