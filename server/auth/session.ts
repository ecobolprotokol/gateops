// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and, ne, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "../db";
import { sessions, accounts, rateLimits, passkeys, type Session, type Account } from "../db/schema";
import { hashToken, generateSessionToken, verifyPassword, hashPassword, generateTempPassword, SESSION_DURATION_MS, IDLE_TIMEOUT_MS, LOCKOUT_DURATION_MS, MAX_FAILED_ATTEMPTS } from "./crypto";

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

export async function verifyLogin(username: string, password: string, ip?: string): Promise<{ account: Account; error?: string } | null> {
  const normalizedUsername = username.toLowerCase().trim();
  const db = getDb();

  const result = await db.select().from(accounts).where(eq(accounts.username, normalizedUsername)).limit(1);
  const account = result[0];

  if (ip) {
    const rateLimit = await checkRateLimit(ip);
    if (!rateLimit.allowed) {
      return { account, error: `Terlalu banyak percobaan dari IP ini. Coba lagi dalam ${rateLimit.retryAfter} detik.` };
    }
  }

  if (account && account.lockedUntil && account.lockedUntil > new Date()) {
    return { account, error: "Terlalu banyak percobaan gagal. Coba lagi dalam 2 menit." };
  }

  const dummyHash = "$argon2id$v=19$m=65536,t=3,p=4$dummy$somesalt";
  let passwordValid = false;

  if (account) {
    passwordValid = await verifyPassword(password, account.passwordHash);
  } else {
    await verifyPassword(password, dummyHash);
  }

  if (!passwordValid) {
    // Super Admin accounts are exempt from account-level lockout by policy.
    // IP-level rate limiting remains available at the login boundary.
    if (account && account.role !== "SUPER_ADMIN") {
      await handleFailedLogin(account.id);
    }
    return { account: account!, error: "Username atau password salah." };
  }

  if (!account) {
    return { account: null as any, error: "Username atau password salah." };
  }

  if (account.status !== "AKTIF") {
    return { account, error: "Akun tidak aktif. Hubungi Super Admin." };
  }

  if (account.approvalStatus !== "DISETUJUI") {
    return { account, error: "Pendaftaran Anda menunggu persetujuan Super Admin." };
  }

  // Opt-in rollout: retain recovery and unenrolled account access.
  if (process.env.PASSKEY_ONLY_ENROLLED === "true" && !account.mustChangePassword && account.role !== "SUPER_ADMIN") {
    const [usedKey] = await db.select({ id: passkeys.id }).from(passkeys).where(and(eq(passkeys.accountId, account.id), sql`${passkeys.lastUsedAt} IS NOT NULL`)).limit(1);
    if (usedKey) return { account, error: "Gunakan Passkey untuk masuk. Hubungi Super Admin jika kehilangan akses." };
  }

  await db.update(accounts).set({ failedLoginCount: 0, lockedUntil: null, updatedAt: new Date() }).where(eq(accounts.id, account.id));

  return { account, error: undefined };
}

async function handleFailedLogin(accountId: string): Promise<void> {
  const db = getDb();
  const now = new Date();
  const lockUntil = new Date(now.getTime() + LOCKOUT_DURATION_MS);

  // Increment and lock decision are evaluated by PostgreSQL in one UPDATE.
  await db.update(accounts).set({
    failedLoginCount: sql`CASE WHEN ${accounts.lockedUntil} IS NOT NULL AND ${accounts.lockedUntil} <= ${now} THEN 1 ELSE ${accounts.failedLoginCount} + 1 END`,
    lockedUntil: sql`CASE
      WHEN ${accounts.lockedUntil} IS NOT NULL AND ${accounts.lockedUntil} <= ${now} THEN NULL
      WHEN ${accounts.failedLoginCount} + 1 >= ${MAX_FAILED_ATTEMPTS} THEN ${lockUntil}
      ELSE ${accounts.lockedUntil}
    END`,
    updatedAt: now,
  }).where(eq(accounts.id, accountId));
}

export async function changePassword(accountId: string, currentPassword: string, newPassword: string, currentSessionId: string): Promise<{ success: boolean; error?: string }> {
  const db = getDb();
  const result = await db.select({ passwordHash: accounts.passwordHash }).from(accounts).where(eq(accounts.id, accountId)).limit(1);
  const account = result[0];

  if (!account) return { success: false, error: "Akun tidak ditemukan." };

  const valid = await verifyPassword(currentPassword, account.passwordHash);
  if (!valid) return { success: false, error: "Password lama tidak benar." };

  if (currentPassword === newPassword) return { success: false, error: "Password baru harus berbeda dari password lama." };

  const newHash = await hashPassword(newPassword);
  await db.update(accounts).set({ passwordHash: newHash, mustChangePassword: false, updatedAt: new Date() }).where(eq(accounts.id, accountId));
  await revokeOtherSessions(accountId, currentSessionId);

  return { success: true };
}

export async function forceChangePassword(accountId: string, currentPassword: string, newPassword: string, currentSessionId: string): Promise<{ success: boolean; error?: string }> {
  const db = getDb();
  const result = await db.select({ passwordHash: accounts.passwordHash, mustChangePassword: accounts.mustChangePassword }).from(accounts).where(eq(accounts.id, accountId)).limit(1);
  const account = result[0];
  if (!account) return { success: false, error: "Akun tidak ditemukan." };
  if (!account.mustChangePassword) return { success: false, error: "Akun tidak sedang diwajibkan mengganti password." };
  if (!(await verifyPassword(currentPassword, account.passwordHash))) return { success: false, error: "Password lama tidak benar." };
  if (currentPassword === newPassword) return { success: false, error: "Password baru harus berbeda dari password lama." };
  const newHash = await hashPassword(newPassword);
  await db.update(accounts).set({ passwordHash: newHash, mustChangePassword: false, updatedAt: new Date() }).where(eq(accounts.id, accountId));
  await revokeOtherSessions(accountId, currentSessionId);
  return { success: true };
}

export async function resetPasswordByAdmin(accountId: string): Promise<{ tempPassword: string }> {
  const tempPassword = generateTempPassword();
  const newHash = await hashPassword(tempPassword);
  const db = getDb();
  await db.update(accounts).set({ passwordHash: newHash, mustChangePassword: true, updatedAt: new Date() }).where(eq(accounts.id, accountId));
  await revokeAllSessions(accountId);
  return { tempPassword };
}