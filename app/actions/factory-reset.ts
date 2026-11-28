"use server";

import { getSession, clearSessionCookie } from "@/server/auth/session";
import { withTransaction } from "@/server/db/client";
import { accounts, sessions, activities, gpsLocations, persitLinks, auditLogs, gates, registrationLink, rateLimits } from "@/server/db/schema";
import { eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function factoryResetAction(confirmation: string) {
  const session = await getSession();
  if (!session || session.account.role !== "SUPER_ADMIN") {
    return { error: "Hanya Super Admin yang dapat menjalankan reset data pabrik." };
  }
  if (confirmation !== "RESET DATA PABRIK GATEOPS") {
    return { error: "Konfirmasi tidak sesuai." };
  }

  await withTransaction(async (tx) => {
    await tx.delete(activities);
    await tx.delete(gpsLocations);
    await tx.delete(persitLinks);
    await tx.delete(auditLogs);
    await tx.delete(gates);
    await tx.delete(registrationLink);
    await tx.delete(rateLimits);
    await tx.delete(sessions).where(ne(sessions.id, session.session.id));
    await tx.delete(accounts).where(ne(accounts.id, session.account.id));
  });

  revalidatePath("/", "layout");
  await clearSessionCookie();
  return { success: true };
}
