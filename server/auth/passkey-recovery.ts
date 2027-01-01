import "server-only";
import { generateRegistrationOptions, verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, accounts, passkeys, passkeyRecoveryTokens } from "../db";
import { hashToken } from "./crypto";
import { getPasskeyConfig, passkeyUserHandle } from "./passkey-config";
import { storePasskeyChallenge, consumePasskeyChallenge } from "./passkey-challenges";
import { createAuditLogInTransaction } from "../audit";

export async function beginPasskeyRecoveryRegistration(token: string) {
  if (typeof token !== "string" || token.length < 32 || token.length > 128) return null;
  const [grant] = await getDb().select({ grant: passkeyRecoveryTokens, account: accounts })
    .from(passkeyRecoveryTokens)
    .innerJoin(accounts, eq(passkeyRecoveryTokens.accountId, accounts.id))
    .where(and(
      eq(passkeyRecoveryTokens.tokenHash, hashToken(token)),
      isNull(passkeyRecoveryTokens.usedAt),
      gt(passkeyRecoveryTokens.expiresAt, new Date()),
      eq(accounts.status, "AKTIF"),
      eq(accounts.approvalStatus, "DISETUJUI"),
    )).limit(1);
  if (!grant || (grant.account.role === "SUPER_ADMIN" && grant.grant.createdBy !== grant.account.id)) return null;
  const config = getPasskeyConfig();
  const options = await generateRegistrationOptions({
    rpName: config.rpName, rpID: config.rpID,
    userID: passkeyUserHandle(grant.account.id), userName: grant.account.nama, userDisplayName: grant.account.nama,
    attestationType: "none",
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
    excludeCredentials: [],
  });
  const challengeId = await storePasskeyChallenge(options.challenge, "registration", token, grant.account.id);
  return { challengeId, options };
}

export async function finishPasskeyRecoveryRegistration(token: string, challengeId: string, response: RegistrationResponseJSON): Promise<boolean> {
  if (typeof token !== "string" || token.length < 32 || token.length > 128) return false;
  const [grant] = await getDb().select({ grant: passkeyRecoveryTokens, account: accounts })
    .from(passkeyRecoveryTokens)
    .innerJoin(accounts, eq(passkeyRecoveryTokens.accountId, accounts.id))
    .where(and(
      eq(passkeyRecoveryTokens.tokenHash, hashToken(token)),
      isNull(passkeyRecoveryTokens.usedAt),
      gt(passkeyRecoveryTokens.expiresAt, new Date()),
      eq(accounts.status, "AKTIF"),
      eq(accounts.approvalStatus, "DISETUJUI"),
    )).limit(1);
  if (!grant || (grant.account.role === "SUPER_ADMIN" && grant.grant.createdBy !== grant.account.id)) return false;
  const challenge = await consumePasskeyChallenge(challengeId, "registration", token, grant.account.id);
  if (!challenge) return false;
  const config = getPasskeyConfig();
  const verified = await verifyRegistrationResponse({
    response, expectedChallenge: challenge, expectedOrigin: config.expectedOrigins,
    expectedRPID: config.rpID, requireUserVerification: true,
  });
  if (!verified.verified || !verified.registrationInfo) return false;
  const { credential, credentialDeviceType, credentialBackedUp } = verified.registrationInfo;
  return getDb().transaction(async (tx) => {
    const [locked] = await tx.select({ grant: passkeyRecoveryTokens, account: accounts })
      .from(passkeyRecoveryTokens)
      .innerJoin(accounts, eq(passkeyRecoveryTokens.accountId, accounts.id))
      .where(and(
        eq(passkeyRecoveryTokens.id, grant.grant.id),
        isNull(passkeyRecoveryTokens.usedAt),
        gt(passkeyRecoveryTokens.expiresAt, new Date()),
      )).for("update").limit(1);
    if (!locked || locked.account.status !== "AKTIF" || locked.account.approvalStatus !== "DISETUJUI") return false;
    const [inserted] = await tx.insert(passkeys).values({
      id: credential.id, accountId: locked.account.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter, transports: credential.transports ?? [],
      deviceType: credentialDeviceType, backedUp: credentialBackedUp,
    }).onConflictDoNothing().returning({ id: passkeys.id });
    if (!inserted) return false;
    const now = new Date();
    await tx.update(passkeyRecoveryTokens).set({ usedAt: now }).where(eq(passkeyRecoveryTokens.id, locked.grant.id));
    await tx.update(accounts).set({
      mustChangePassword: false, passkeyRequired: true,
      failedLoginCount: 0, lockedUntil: null, updatedAt: now,
    }).where(eq(accounts.id, locked.account.id));
    const [admin] = await tx.select().from(accounts).where(eq(accounts.id, locked.grant.createdBy)).limit(1);
    await createAuditLogInTransaction(tx, admin ?? null, "PASSKEY_RECOVERY_COMPLETED", "account", locked.account.id, {});
    return true;
  });
}
