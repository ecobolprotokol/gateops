import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "../../server/db";
import { sessions, accounts, rateLimits } from "../../server/db/schema";
import { verifyLogin, checkRateLimit } from "../../server/auth/session";

const TEST_DB_URL = "postgresql://gateops:gateops@localhost:5432/gateops";

describe("Passkey-only authentication", () => {
  beforeAll(async () => { process.env.DATABASE_URL = TEST_DB_URL; });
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

  it("never authenticates with a username and password", async () => {
    expect(await verifyLogin("any-user", "any-password")).toBeNull();
    expect(await verifyLogin("superadmin", "correct-password")).toBeNull();
    expect(await verifyLogin("unknown", "anything", "192.0.2.1")).toBeNull();
  });

  it("enforces per-IP request limits", async () => {
    const ip = "192.168.1.100";
    for (let i = 0; i < 300; i++) expect((await checkRateLimit(ip)).allowed).toBe(true);
    const limited = await checkRateLimit(ip);
    expect(limited.allowed).toBe(false);
    expect(limited.retryAfter).toBeGreaterThan(0);
    expect(limited.retryAfter).toBeLessThanOrEqual(900);
  });

  it("resets the rate limit after its window expires", async () => {
    const ip = "192.168.1.101";
    await getDb().insert(rateLimits).values({
      key: ip, count: 5,
      windowStart: new Date(Date.now() - 20 * 60 * 1000),
      expiresAt: new Date(Date.now() - 5 * 60 * 1000),
    });
    expect((await checkRateLimit(ip)).allowed).toBe(true);
  });
});
