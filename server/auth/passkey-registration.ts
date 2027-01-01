import "server-only";
import { generateRegistrationOptions, verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON, AuthenticatorTransportFuture } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { beginPasskeyReauthentication, finishPasskeyReauthentication } from "./passkey-authentication";
import { eq } from "drizzle-orm";
import { getDb, passkeys } from "../db";
import { getSession, checkRateLimit } from "./session";
import { verifyPassword } from "./crypto";
import { getPasskeyConfig, passkeyUserHandle } from "./passkey-config";
import { storePasskeyChallenge, consumePasskeyChallenge } from "./passkey-challenges";

export async function beginPasskeyRegistration(password: string) {
  const current = await getSession();
  if (!current || current.account.mustChangePassword) return null;
  const { account } = current;
  const limit = await checkRateLimit("passkey-enroll:" + account.id, 5);
  if (!limit.allowed || !(await verifyPassword(password, account.passwordHash))) return null;
  return registrationOptions(current);
}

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
    userID: passkeyUserHandle(account.id), userName: account.username,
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
    response, expectedChallenge: challenge, expectedOrigin: config.origin,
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
