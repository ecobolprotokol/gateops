import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "../../server/db";
import { accounts, sessions, passkeyRecoveryTokens } from "../../server/db/schema";
import { createInitialSuperAdmin, hasActiveSuperAdmin } from "../../server/domain/setup";

const TEST_DB_URL = "postgresql://gateops:gateops@localhost:5432/gateops";

describe("Initial Super Admin setup integration", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = TEST_DB_URL;
    process.env.INITIAL_ADMIN_CODE = "test-setup-code";
  });

  beforeEach(async () => {
    const db = getDb();
    await db.delete(sessions);
    await db.delete(passkeyRecoveryTokens);
    await db.delete(accounts);
  });

  it("rejects malformed setup data before touching the database", async () => {
    const result = await createInitialSuperAdmin({
      code: "test-setup-code",
      nama: "A",
      username: "Invalid Username",
    }, async () => undefined);

    expect(result).toMatchObject({
      ok: false,
      status: 400,
      code: "VALIDATION_FAILED",
    });
    expect(await hasActiveSuperAdmin()).toBe(false);
  });

  it("allows only one Super Admin when two setup requests race", async () => {
    const createSessionStub = async () => undefined;
    const payload = {
      code: "test-setup-code",
      nama: "Administrator Pertama",
      username: "admin_pertama",
    };

    const results = await Promise.all([
      createInitialSuperAdmin(payload, createSessionStub),
      createInitialSuperAdmin(payload, createSessionStub),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok)).toHaveLength(1);
    expect(results.find((result) => !result.ok)).toMatchObject({
      ok: false,
      status: 403,
      code: "FORBIDDEN",
    });
    expect(await hasActiveSuperAdmin()).toBe(true);
    const bootstrapGrants = await db.select().from(passkeyRecoveryTokens);
    expect(bootstrapGrants).toHaveLength(1);
    expect(bootstrapGrants[0].createdBy).toBe(bootstrapGrants[0].accountId);

    const db = getDb();
    const admins = await db.select().from(accounts);
    expect(admins.filter((account) => account.role === "SUPER_ADMIN" && account.status === "AKTIF")).toHaveLength(1);
  });
});
