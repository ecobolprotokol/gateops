// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and, ne, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "../db";
import { sessions, accounts, rateLimits, type Session, type Account } from "../db/schema";
import { hashToken, generateSessionToken, SESSION_DURATION_MS, IDLE_TIMEOUT_MS, LOCKOUT_DURATION_MS, MAX_FAILED_ATTEMPTS } from "./crypto";

export { hashPassword, LOCKOUT_DURATION_MS, MAX_FAILED_ATTEMPTS } from "./crypto";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 300;

export async function checkRateLimit(ip: string, maxAttempts = RATE_LIMIT_MAX_ATTEMPTS): Promise<{ allowed: boolean; retryAfter?: number }> {
  const db = getDb();
  const now = new Date();
  const nextExpiresAt = new Date(now.getTime() + RATE_LIMIT_WINDOW_MS);

  // A single atomic UPSERT prevents concurrent requests from overwriting counters.
  const [entry] = await db.insert(rateLimits).values({
    key: ip,
    count: 1,
    windowStart: now,
    expiresAt: nextExpiresAt,
  }).onConflictDoUpdate({
    target: rateLimits.key,
    set: {
      count: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now} THEN 1 ELSE ${rateLimits.count} + 1 END`,
      windowStart: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now} THEN ${now} ELSE ${rateLimits.windowStart} END`,
      expiresAt: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now} THEN ${nextExpiresAt} ELSE ${rateLimits.expiresAt} END`,
    },
  }).returning({ count: rateLimits.count, expiresAt: rateLimits.expiresAt });

  if (entry.count <= maxAttempts) return { allowed: true };

  const retryAfter = Math.max(1, Math.ceil((entry.expiresAt.getTime() - now.getTime()) / 1000));
  return { allowed: false, retryAfter };
}

export async function createSession(accountId: string): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

  await getDb().insert(sessions).values({
    accountId,
    tokenHash,
    createdAt: now,
    lastSeenAt: now,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set("gateops_session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  });

  return token;
}

export async function getSession(): Promise<{ session: Session; account: Account } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("gateops_session")?.value;
  if (!token) return null;

  const tokenHash = hashToken(token);
  const db = getDb();

  const result = await db
    .select({ session: sessions, account: accounts })
    .from(sessions)
    .innerJoin(accounts, eq(sessions.accountId, accounts.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1);

  if (result.length === 0) return null;

  const { session, account } = result[0];

  if (session.revokedAt || session.expiresAt < new Date()) {
    await revokeSession(session.id);
    return null;
  }

  const idleMs = Date.now() - session.lastSeenAt.getTime();
  if (idleMs > IDLE_TIMEOUT_MS) {
    await revokeSession(session.id);
    return null;
  }

  if (account.status !== "AKTIF" || account.approvalStatus !== "DISETUJUI") {
    return null;
  }

  if (idleMs > 60 * 1000) {
    await db.update(sessions).set({ lastSeenAt: new Date() }).where(eq(sessions.id, session.id));
  }

  return { session, account };
}

export async function revokeSession(sessionId: string): Promise<void> {
  await getDb().update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, sessionId));
}

export async function revokeAllSessions(accountId: string): Promise<void> {
  await getDb().update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.accountId, accountId));
}

export async function revokeOtherSessions(accountId: string, currentSessionId: string): Promise<void> {
  await getDb().update(sessions).set({ revokedAt: new Date() }).where(and(eq(sessions.accountId, accountId), ne(sessions.id, currentSessionId)));
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("gateops_session");
}

// Password authentication is retired. All sign-in must use the Passkey endpoints.
export async function verifyLogin(_username: string, _password: string, _ip?: string): Promise<null> {
  return null;
}


