"use server";

import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getRegistrationLink, enableRegistrationLink, disableRegistrationLink, regenerateRegistrationLink, validateRegistrationToken } from "@/server/domain/registration";
import { registerPersonnel, type PersonnelInput } from "@/server/domain/personnel";
import { revalidatePath } from "next/cache";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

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
  return validateRegistrationToken(token);
}

export async function registerPersonnelAction(data: {
  nrp: string;
  nama: string;
  pangkat: string;
  jabatan: string;
  username: string;
  password: string;
}) {
  return registerPersonnel(data as PersonnelInput);
}