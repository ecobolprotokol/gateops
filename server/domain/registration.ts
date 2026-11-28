// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and } from "drizzle-orm";
import { getDb, withTransaction } from "../db";
import { registrationLink } from "../db/schema";
import { generateRegistrationToken, hashToken } from "../auth/crypto";
import { createAuditLogInTransaction } from "../audit";
import { type Account } from "../auth/authorization";

export async function getRegistrationLink(): Promise<{ isEnabled: boolean; token?: string } | null> {
  const db = getDb();
  const result = await db.select().from(registrationLink).where(eq(registrationLink.id, 1)).limit(1);
  if (result.length === 0) return null;
  return { isEnabled: result[0].isEnabled };
}

export async function getRegistrationLinkDetails(): Promise<{ isEnabled: boolean; token: string } | null> {
  const db = getDb();
  const result = await db.select().from(registrationLink).where(eq(registrationLink.id, 1)).limit(1);
  if (result.length === 0) return null;
  if (!result[0].isEnabled) return { isEnabled: false, token: "" };
  return { isEnabled: true, token: result[0].tokenHash ?? "" };
}

export async function enableRegistrationLink(actor: Account): Promise<{ token: string }> {
  return withTransaction(async (tx) => {
    const token = generateRegistrationToken();
    const tokenHash = hashToken(token);
    const now = new Date();

    // Upsert so the action works even on a fresh database with no config row yet.
    await tx.insert(registrationLink).values({ id: 1, tokenHash, isEnabled: true, updatedAt: now })
      .onConflictDoUpdate({
        target: registrationLink.id,
        set: { tokenHash, isEnabled: true, updatedAt: now },
      });
    await createAuditLogInTransaction(tx, actor, "REGISTRATION_LINK_UPDATED", "registration_link", "1", { action: "ENABLED" });

    return { token };
  });
}

export async function disableRegistrationLink(actor: Account): Promise<void> {
  return withTransaction(async (tx) => {
    const now = new Date();
    await tx.insert(registrationLink).values({ id: 1, tokenHash: null, isEnabled: false, updatedAt: now })
      .onConflictDoUpdate({
        target: registrationLink.id,
        set: { isEnabled: false, updatedAt: now },
      });
    await createAuditLogInTransaction(tx, actor, "REGISTRATION_LINK_UPDATED", "registration_link", "1", { action: "DISABLED" });
  });
}

export async function regenerateRegistrationLink(actor: Account): Promise<{ token: string }> {
  return withTransaction(async (tx) => {
    const token = generateRegistrationToken();
    const tokenHash = hashToken(token);
    const now = new Date();

    await tx.insert(registrationLink).values({ id: 1, tokenHash, isEnabled: true, updatedAt: now })
      .onConflictDoUpdate({
        target: registrationLink.id,
        set: { tokenHash, isEnabled: true, updatedAt: now },
      });
    await createAuditLogInTransaction(tx, actor, "REGISTRATION_LINK_UPDATED", "registration_link", "1", { action: "REGENERATED" });

    return { token };
  });
}

export async function validateRegistrationToken(token: string): Promise<boolean> {
  const db = getDb();
  const tokenHash = hashToken(token);
  const result = await db.select().from(registrationLink).where(and(eq(registrationLink.id, 1), eq(registrationLink.tokenHash, tokenHash), eq(registrationLink.isEnabled, true))).limit(1);
  return result.length > 0;
}
