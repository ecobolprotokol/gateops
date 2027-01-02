import "server-only";
import { generateRegistrationOptions, verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON, AuthenticatorTransportFuture } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { beginPasskeyReauthentication, finishPasskeyReauthentication } from "./passkey-authentication";
import { eq, and, gt } from "drizzle-orm";
import { getDb, passkeys, accounts, registrationLink } from "../db";
import { getSession, checkRateLimit } from "./session";
import { getPasskeyConfig, passkeyUserHandle } from "./passkey-config";
import { hashToken } from "./crypto";
import { storePasskeyChallenge, consumePasskeyChallenge } from "./passkey-challenges";

export async function beginRegistrationReauthentication() {
  const current = await getSession();
  if (!current || current.account.mustChangePassword) return null;
  if (!(await checkRateLimit("passkey-enroll:" + current.account.id, 5)).allowed) return null;
  return beginPasskeyReauthentication(current.session.id, current.account.id, "register");
}

export async function authorizeRegistrationWithPasskey(challengeId: string, response: AuthenticationResponseJSON) {
  const current = await getSession();
  if (!current || current.account.mustChangePassword) return null;
  if (!(await finishPasskeyReauthentication(current.session.id, current.account.id, "register", challengeId, response))) return null;
  return registrationOptions(current);
}

async function registrationOptions(current: NonNullable<Awaited<ReturnType<typeof getSession>>>) {
  const { account, session } = current;
  const config = getPasskeyConfig();
  const existing = await getDb().select().from(passkeys).where(eq(passkeys.accountId, account.id));
  const options = await generateRegistrationOptions({
    rpName: config.rpName, rpID: config.rpID,
    userID: passkeyUserHandle(account.id), userName: account.nama, userDisplayName: account.nama,
    attestationType: "none",
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
    excludeCredentials: existing.map(key => ({
      id: key.id, transports: key.transports as AuthenticatorTransportFuture[],
    })),
  });
  const challengeId = await storePasskeyChallenge(options.challenge, "registration", session.id, account.id);
  return { challengeId, options };
}

export async function finishPasskeyRegistration(challengeId: string, response: RegistrationResponseJSON) {
  const current = await getSession();
  if (!current || current.account.mustChangePassword) return false;
  const { account, session } = current;
  const challenge = await consumePasskeyChallenge(challengeId, "registration", session.id, account.id);
  if (!challenge) return false;
  const config = getPasskeyConfig();
  const result = await verifyRegistrationResponse({
    response, expectedChallenge: challenge, expectedOrigin: config.expectedOrigins,
    expectedRPID: config.rpID, requireUserVerification: true,
  });
  if (!result.verified || !result.registrationInfo) return false;
  const { credential, credentialDeviceType, credentialBackedUp } = result.registrationInfo;
  const inserted = await getDb().insert(passkeys).values({
    id: credential.id, accountId: account.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter, transports: credential.transports ?? [],
    deviceType: credentialDeviceType, backedUp: credentialBackedUp,
  }).onConflictDoNothing().returning({ id: passkeys.id });
  return inserted.length === 1;
}


export async function beginRegistrationPasskey(accountId: string, registrationToken: string) {
  const db = getDb();
  // Validate registration token is active
  const tokenHash = hashToken(registrationToken);
  const link = await db.select().from(registrationLink).where(and(eq(registrationLink.id, 1), eq(registrationLink.tokenHash, tokenHash), eq(registrationLink.isEnabled, true))).limit(1);
  if (link.length === 0) return null;

  // Rate limit
  if (!(await checkRateLimit("passkey-reg:" + accountId, 5)).allowed) return null;

  // Account must be a recently created pending personnel with no passkeys yet
  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId)).limit(1);
  if (!account || account.role !== "PERSONEL" || account.approvalStatus !== "MENUNGGU") return null;
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  if (account.createdAt < tenMinutesAgo) return null;

  const existing = await db.select().from(passkeys).where(eq(passkeys.accountId, accountId));
  if (existing.length > 0) return null;

  const config = getPasskeyConfig();
  const options = await generateRegistrationOptions({
    rpName: config.rpName, rpID: config.rpID,
    userID: passkeyUserHandle(account.id), userName: account.nama, userDisplayName: account.nama,
    attestationType: "none",
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
    excludeCredentials: [],
  });
  const challengeId = await storePasskeyChallenge(options.challenge, "registration", registrationToken, account.id);
  return { challengeId, options };
}

export async function finishRegistrationPasskeyUnauth(
  challengeId: string, response: RegistrationResponseJSON, accountId: string, registrationToken: string,
) {
  const db = getDb();
  const tokenHash = hashToken(registrationToken);
  const link = await db.select().from(registrationLink).where(and(eq(registrationLink.id, 1), eq(registrationLink.tokenHash, tokenHash), eq(registrationLink.isEnabled, true))).limit(1);
  if (link.length === 0) return false;

  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId)).limit(1);
  if (!account || account.role !== "PERSONEL" || account.approvalStatus !== "MENUNGGU") return false;
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  if (account.createdAt < tenMinutesAgo) return false;

  const challenge = await consumePasskeyChallenge(challengeId, "registration", registrationToken, accountId);
  if (!challenge) return false;

  const config = getPasskeyConfig();
  const result = await verifyRegistrationResponse({
    response, expectedChallenge: challenge, expectedOrigin: config.expectedOrigins,
    expectedRPID: config.rpID, requireUserVerification: true,
  });
  if (!result.verified || !result.registrationInfo) return false;
  const { credential, credentialDeviceType, credentialBackedUp } = result.registrationInfo;
  const inserted = await db.insert(passkeys).values({
    id: credential.id, accountId: account.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter, transports: credential.transports ?? [],
    deviceType: credentialDeviceType, backedUp: credentialBackedUp,
  }).onConflictDoNothing().returning({ id: passkeys.id });
  return inserted.length === 1;
}
