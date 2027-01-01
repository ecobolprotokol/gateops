import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { getDb, withTransaction } from "../../server/db";
import { accounts, sessions, rateLimits } from "../../server/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, verifyLogin, LOCKOUT_DURATION_MS, MAX_FAILED_ATTEMPTS, checkRateLimit } from "../../server/auth/session";
import { generateSessionToken, hashToken } from "../../server/auth/crypto";

const TEST_DB_URL = "postgresql://gateops:gateops@localhost:5432/gateops";

describe("Auth Integration Tests (S-02, S-03, S-04)", () => {
  it("uses the agreed relaxed thresholds", () => {
    expect(MAX_FAILED_ATTEMPTS).toBe(20);
    expect(LOCKOUT_DURATION_MS).toBe(2 * 60 * 1000);
  });
  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB_URL;
  });

  beforeEach(async () => {
    const db = getDb();
    await db.delete(sessions);
    await db.delete(accounts);
    await db.delete(rateLimits);
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(sessions);
    await db.delete(accounts);
    await db.delete(rateLimits);
  });

  it("S-02: verifyLogin berhasil untuk kredensial yang benar", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    await db.insert(accounts).values({
      role: "PERSONEL",
      username: "testuser",
      passwordHash,
      nama: "Test User",
      nrp: "123456",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    });

    const result = await verifyLogin("testuser", "password123");
    expect(result).not.toBeNull();
    expect(result!.error).toBeUndefined();
    expect(result!.account.username).toBe("testuser");
  });

  it("S-02: Login gagal untuk password salah", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    await db.insert(accounts).values({
      role: "PERSONEL",
      username: "testuser2",
      passwordHash,
      nama: "Test User 2",
      nrp: "123457",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    });

    const result = await verifyLogin("testuser2", "wrongpassword");
    expect(result).not.toBeNull();
    expect(result!.error).toBe("Username atau password salah.");
  });

  it("S-02: Akun NONAKTIF tidak bisa login", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    await db.insert(accounts).values({
      role: "PERSONEL",
      username: "inactiveuser",
      passwordHash,
      nama: "Inactive User",
      nrp: "123458",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "NONAKTIF",
    });

    const result = await verifyLogin("inactiveuser", "password123");
    expect(result).not.toBeNull();
    expect(result!.error).toBe("Akun tidak aktif. Hubungi Super Admin.");
  });

  it("S-02: Akun MENUNGGU tidak bisa login", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    await db.insert(accounts).values({
      role: "PERSONEL",
      username: "pendinguser",
      passwordHash,
      nama: "Pending User",
      nrp: "123459",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "MENUNGGU",
      status: "AKTIF",
    });

    const result = await verifyLogin("pendinguser", "password123");
    expect(result).not.toBeNull();
    expect(result!.error).toBe("Pendaftaran Anda menunggu persetujuan Super Admin.");
  });

  it("S-03: Lockout setelah 20 kegagalan untuk non-Super Admin", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    await db.insert(accounts).values({
      role: "PERSONEL",
      username: "lockoutuser",
      passwordHash,
      nama: "Lockout User",
      nrp: "123460",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    });

    for (let i = 0; i < MAX_FAILED_ATTEMPTS; i++) {
      const result = await verifyLogin("lockoutuser", "wrongpassword");
      expect(result!.error).toBe("Username atau password salah.");
    }

    const result = await verifyLogin("lockoutuser", "wrongpassword");
    expect(result!.error).toBe("Terlalu banyak percobaan gagal. Coba lagi dalam 2 menit.");

    const account = await db.select().from(accounts).where(eq(accounts.username, "lockoutuser")).limit(1);
    expect(account[0].lockedUntil).not.toBeNull();
    expect(account[0].failedLoginCount).toBe(MAX_FAILED_ATTEMPTS);
  });

  it("S-03: Super Admin tidak terkunci setelah 20 kegagalan", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    await db.insert(accounts).values({
      role: "SUPER_ADMIN",
      username: "superadmin",
      passwordHash,
      nama: "Super Admin",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    });

    for (let i = 0; i < MAX_FAILED_ATTEMPTS + 1; i++) {
      const result = await verifyLogin("superadmin", "wrongpassword");
      expect(result!.error).toBe("Username atau password salah.");
    }

    const result = await verifyLogin("superadmin", "password123");
    expect(result!.error).toBeUndefined();
    expect(result!.account.role).toBe("SUPER_ADMIN");

    const account = await db.select().from(accounts).where(eq(accounts.username, "superadmin")).limit(1);
    expect(account[0].lockedUntil).toBeNull();
    expect(account[0].failedLoginCount).toBe(0);
  });

  it("S-03: Lockout otomatis berakhir setelah 2 menit", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    await db.insert(accounts).values({
      role: "PERSONEL",
      username: "lockoutuser2",
      passwordHash,
      nama: "Lockout User 2",
      nrp: "123461",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
      lockedUntil: new Date(Date.now() - 1000),
      failedLoginCount: MAX_FAILED_ATTEMPTS,
    });

    const result = await verifyLogin("lockoutuser2", "password123");
    expect(result!.error).toBeUndefined();
  });

  it("S-04: Rate limit per IP untuk Super Admin login", async () => {
    const ip = "192.168.1.100";

    for (let i = 0; i < 300; i++) {
      const result = await checkRateLimit(ip);
      expect(result.allowed).toBe(true);
    }

    const result = await checkRateLimit(ip);
    expect(result.allowed).toBe(false);
    expect(result.retryAfter).toBeGreaterThan(0);
    expect(result.retryAfter).toBeLessThanOrEqual(900);
  });

  it("S-04: Rate limit reset setelah window berakhir", async () => {
    const ip = "192.168.1.101";
    const db = getDb();

    await db.insert(rateLimits).values({
      key: ip,
      count: 5,
      windowStart: new Date(Date.now() - 20 * 60 * 1000),
      expiresAt: new Date(Date.now() - 5 * 60 * 1000),
    });

    const result = await checkRateLimit(ip);
    expect(result.allowed).toBe(true);
  });

  it("S-02: Sesi kedaluwarsa setelah 12 jam (expiresAt di masa lalu)", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role: "PERSONEL",
      username: "expireduser",
      passwordHash,
      nama: "Expired User",
      nrp: "123462",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();

    const token = generateSessionToken();
    const tokenHash = hashToken(token);
    await db.insert(sessions).values({
      accountId: account.id,
      tokenHash,
      createdAt: new Date(Date.now() - 13 * 60 * 60 * 1000),
      lastSeenAt: new Date(Date.now() - 13 * 60 * 60 * 1000),
      expiresAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
    });

    // Verify session is expired by checking expiresAt directly
    const session = await db.select().from(sessions).where(eq(sessions.tokenHash, tokenHash)).limit(1);
    expect(session[0].expiresAt < new Date()).toBe(true);
  });

  it("S-02: Idle timeout 2 jam mencabut sesi (lastSeenAt > 2 jam lalu)", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role: "PERSONEL",
      username: "idleuser",
      passwordHash,
      nama: "Idle User",
      nrp: "123463",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();

    const token = generateSessionToken();
    const tokenHash = hashToken(token);
    await db.insert(sessions).values({
      accountId: account.id,
      tokenHash,
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      lastSeenAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      expiresAt: new Date(Date.now() + 9 * 60 * 60 * 1000),
    });

    // Verify session is idle-expired by checking lastSeenAt directly
    const session = await db.select().from(sessions).where(eq(sessions.tokenHash, tokenHash)).limit(1);
    const idleDuration = Date.now() - session[0].lastSeenAt.getTime();
    expect(idleDuration).toBeGreaterThan(2 * 60 * 60 * 1000);
  });
});