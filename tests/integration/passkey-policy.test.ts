import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { getDb, accounts, passkeys } from "../../server/db";
import { hashPassword, verifyLogin } from "../../server/auth/session";
import type { Account } from "../../server/db/schema";

describe("Gradual passkey-only policy", () => {
  let account: Account;
  const password = "passkey-policy-test-password";
  beforeEach(async () => {
    process.env.DATABASE_URL = "postgresql://gateops:gateops@localhost:5432/gateops";
    [account] = await getDb().insert(accounts).values({
      username: "passkey_policy_test", nama: "Policy Test",
      passwordHash: await hashPassword(password), role: "PERSONEL",
      status: "AKTIF", approvalStatus: "DISETUJUI", mustChangePassword: false, passkeyRequired: true,
    }).returning();
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    if (account) await getDb().delete(accounts).where(eq(accounts.id, account.id));
  });
  async function addKey(used: boolean) {
    await getDb().insert(passkeys).values({
      id: "policy-test-key", accountId: account.id, publicKey: "test",
      deviceType: "singleDevice", backedUp: false, lastUsedAt: used ? new Date() : null,
    });
  }
  const login = () => verifyLogin("passkey_policy_test", password);
  it("allows unenrolled accounts and untested credentials", async () => {
    expect((await login())?.error).toBeUndefined();
    await addKey(false);
    expect((await login())?.error).toBeUndefined();
  });
  it("rejects password login after successful passkey use", async () => {
    await addKey(true);
    expect((await login())?.error).toContain("Gunakan Passkey");
    await getDb().update(accounts).set({ passkeyRequired: false }).where(eq(accounts.id, account.id));
    expect((await login())?.error).toBeUndefined();
  });
  it("preserves emergency administrator and forced-password recovery", async () => {
    await addKey(true);
    await getDb().update(accounts).set({ mustChangePassword: true }).where(eq(accounts.id, account.id));
    expect((await login())?.error).toBeUndefined();
    await getDb().update(accounts).set({ mustChangePassword: false, role: "SUPER_ADMIN", passkeyRequired: true }).where(eq(accounts.id, account.id));
    expect((await login())?.error).toBeUndefined();
  });
});
