import "server-only";
import { and, eq, gt, lt, isNull } from "drizzle-orm";
import { getDb, authChallenges } from "../db";
import { hashToken } from "./crypto";

type Purpose = "registration" | "authentication";
const TTL_MS = 5 * 60 * 1000;

export async function storePasskeyChallenge(
  challenge: string, purpose: Purpose, binding: string, accountId: string | null,
): Promise<string> {
  if (!binding || !challenge || (purpose === "registration" && !accountId)) {
    throw new Error("Invalid challenge context");
  }
  const db = getDb();
  const now = new Date();
  await db.delete(authChallenges).where(lt(authChallenges.expiresAt, now));
  const [row] = await db.insert(authChallenges).values({
    challenge, purpose, accountId, bindingHash: hashToken(binding),
    expiresAt: new Date(now.getTime() + TTL_MS),
  }).returning({ id: authChallenges.id });
  return row.id;
}

export async function consumePasskeyChallenge(
  id: string, purpose: Purpose, binding: string, accountId: string | null,
): Promise<string | null> {
  if (!binding || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  if (purpose === "registration" && !accountId) return null;
  const [row] = await getDb().delete(authChallenges).where(and(
    eq(authChallenges.id, id),
    eq(authChallenges.purpose, purpose),
    eq(authChallenges.bindingHash, hashToken(binding)),
    gt(authChallenges.expiresAt, new Date()),
    accountId === null ? isNull(authChallenges.accountId) : eq(authChallenges.accountId, accountId),
  )).returning({ challenge: authChallenges.challenge });
  return row?.challenge ?? null;
}
