import "server-only";
import { generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON, AuthenticatorTransportFuture } from "@simplewebauthn/server";
import { and, eq } from "drizzle-orm";
import { getDb, accounts, passkeys } from "../db";
import { createSession } from "./session";
import { getPasskeyConfig, passkeyUserHandle } from "./passkey-config";
import { storePasskeyChallenge, consumePasskeyChallenge } from "./passkey-challenges";

export async function beginPasskeyAuthentication(binding: string, username?: string) {
  if (username === undefined) {
    const options = await generateAuthenticationOptions({ rpID: getPasskeyConfig().rpID, userVerification: "required" });
    const challengeId = await storePasskeyChallenge(options.challenge, "authentication", binding, null);
    return { challengeId, options };
  }
  const normalizedUsername = username.trim().toLowerCase();
  if (!/^[a-z][a-z0-9._]{2,31}$/.test(normalizedUsername)) return null;
  const db = getDb();
  const [account] = await db.select({
    id: accounts.id, status: accounts.status, approvalStatus: accounts.approvalStatus,
    mustChangePassword: accounts.mustChangePassword,
  }).from(accounts).where(eq(accounts.username, normalizedUsername)).limit(1);
  if (!account || account.status !== "AKTIF" || account.approvalStatus !== "DISETUJUI" || account.mustChangePassword) return null;
  const keys = await db.select({
    id: passkeys.id, transports: passkeys.transports,
  }).from(passkeys).where(eq(passkeys.accountId, account.id));
  if (!keys.length) return null;
  const config = getPasskeyConfig();
  const options = await generateAuthenticationOptions({
    rpID: config.rpID, userVerification: "required",
    allowCredentials: keys.map(key => ({
      id: key.id, transports: key.transports as AuthenticatorTransportFuture[],
    })),
  });
  const challengeId = await storePasskeyChallenge(options.challenge, "authentication", binding, null);
  return { challengeId, options };
}

export async function finishPasskeyAuthentication(
  challengeId: string, binding: string, response: AuthenticationResponseJSON,
) {
  return verifyPasskeyAssertion(challengeId, binding, response, null);
}

export async function beginPasskeyReauthentication(sessionId: string, accountId: string, operation: string) {
  const keys = await getDb().select().from(passkeys).where(eq(passkeys.accountId, accountId));
  if (!keys.length) return null;
  const options = await generateAuthenticationOptions({
    rpID: getPasskeyConfig().rpID, userVerification: "required",
    allowCredentials: keys.map(key => ({ id: key.id, transports: key.transports as AuthenticatorTransportFuture[] })),
  });
  const challengeId = await storePasskeyChallenge(options.challenge, "authentication", JSON.stringify([sessionId, operation]), accountId);
  return { challengeId, options };
}

export async function finishPasskeyReauthentication(sessionId: string, accountId: string, operation: string, challengeId: string, response: AuthenticationResponseJSON) {
  return verifyPasskeyAssertion(challengeId, JSON.stringify([sessionId, operation]), response, accountId);
}

async function verifyPasskeyAssertion(challengeId: string, binding: string, response: AuthenticationResponseJSON, accountId: string | null) {
  const challenge = await consumePasskeyChallenge(challengeId, "authentication", binding, accountId);
  if (!challenge) return false;
  const db = getDb();
  const [row] = await db.select({ key: passkeys, account: accounts }).from(passkeys)
    .innerJoin(accounts, eq(passkeys.accountId, accounts.id))
    .where(eq(passkeys.id, response.id)).limit(1);
  if (!row) return false;
  const { key, account } = row;
  if (accountId !== null && account.id !== accountId) return false;
  if (account.status !== "AKTIF" || account.approvalStatus !== "DISETUJUI" || account.mustChangePassword) return false;
  if (response.response.userHandle != null && response.response.userHandle !== Buffer.from(passkeyUserHandle(account.id)).toString("base64url")) return false;
  const config = getPasskeyConfig();
  const result = await verifyAuthenticationResponse({
    response, expectedChallenge: challenge, expectedOrigin: config.expectedOrigins,
    expectedRPID: config.rpID, requireUserVerification: true,
    credential: {
      id: key.id, publicKey: new Uint8Array(Buffer.from(key.publicKey, "base64url")),
      counter: key.counter, transports: key.transports as AuthenticatorTransportFuture[],
    },
  });
  if (!result.verified) return false;
  const updated = await db.update(passkeys).set({
    counter: result.authenticationInfo.newCounter,
    backedUp: result.authenticationInfo.credentialBackedUp,
    lastUsedAt: new Date(),
  }).where(and(eq(passkeys.id, key.id), eq(passkeys.counter, key.counter)))
    .returning({ id: passkeys.id });
  if (!updated.length) return false;
  const [active] = await db.select({ id: accounts.id }).from(accounts).where(and(
    eq(accounts.id, account.id), eq(accounts.status, "AKTIF"),
    eq(accounts.approvalStatus, "DISETUJUI"), eq(accounts.mustChangePassword, false),
  )).limit(1);
  if (!active) return false;
  if (accountId === null) await createSession(account.id);
  return true;
}
