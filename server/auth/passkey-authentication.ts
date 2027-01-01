import "server-only";
import { generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON, AuthenticatorTransportFuture } from "@simplewebauthn/server";
import { and, eq } from "drizzle-orm";
import { getDb, accounts, passkeys } from "../db";
import { createSession } from "./session";
import { getPasskeyConfig, passkeyUserHandle } from "./passkey-config";
import { storePasskeyChallenge, consumePasskeyChallenge } from "./passkey-challenges";

export async function beginPasskeyAuthentication(binding: string) {
  const config = getPasskeyConfig();
  const options = await generateAuthenticationOptions({
    rpID: config.rpID, userVerification: "required",
  });
  const challengeId = await storePasskeyChallenge(options.challenge, "authentication", binding, null);
  return { challengeId, options };
}

export async function finishPasskeyAuthentication(
  challengeId: string, binding: string, response: AuthenticationResponseJSON,
) {
  const challenge = await consumePasskeyChallenge(challengeId, "authentication", binding, null);
  if (!challenge) return false;
  const db = getDb();
  const [row] = await db.select({ key: passkeys, account: accounts }).from(passkeys)
    .innerJoin(accounts, eq(passkeys.accountId, accounts.id))
    .where(eq(passkeys.id, response.id)).limit(1);
  if (!row) return false;
  const { key, account } = row;
  if (account.status !== "AKTIF" || account.approvalStatus !== "DISETUJUI" || account.mustChangePassword) return false;
  if (response.response.userHandle !== Buffer.from(passkeyUserHandle(account.id)).toString("base64url")) return false;
  const config = getPasskeyConfig();
  const result = await verifyAuthenticationResponse({
    response, expectedChallenge: challenge, expectedOrigin: config.origin,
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
  await createSession(account.id);
  return true;
}
