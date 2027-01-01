import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { getDb, accounts, passkeys, auditLogs } from "../../server/db";
import { setAccountPasskeyPolicy } from "../../server/domain/account";
import { verifyLogin } from "../../server/auth/session";
import type { Account } from "../../server/db/schema";

describe("Passkey policy under Passkey-only authentication", () => {
  let account: Account;
  let admin: Account | undefined;
  beforeEach(async () => {
    process.env.DATABASE_URL = "postgresql://gateops:gateops@localhost:5432/gateops";
    [account] = await getDb().insert(accounts).values({
      username: "passkey_policy_test", nama: "Policy Test", passwordHash: "opaque-random",
      role: "PERSONEL", status: "AKTIF", approvalStatus: "DISETUJUI",
      mustChangePassword: false, passkeyRequired: false,
    }).returning();
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    if (account) await getDb().delete(accounts).where(eq(accounts.id, account.id));
    if (admin) await getDb().delete(accounts).where(eq(accounts.id, admin.id));
  });
  async function addKey(used: boolean) {
    await getDb().insert(passkeys).values({
      id: "policy-test-key", accountId: account.id, publicKey: "test",
      deviceType: "singleDevice", backedUp: false, lastUsedAt: used ? new Date() : null,
    });
  }
  it("never falls back to password authentication regardless of account policy", async () => {
    expect(await verifyLogin(account.username, "any-password")).toBeNull();
    await getDb().update(accounts).set({ passkeyRequired: true }).where(eq(accounts.id, account.id));
    expect(await verifyLogin(account.username, "any-password")).toBeNull();
    await getDb().update(accounts).set({ passkeyRequired: false }).where(eq(accounts.id, account.id));
    expect(await verifyLogin(account.username, "any-password")).toBeNull();
  });
  it("requires a tested passkey before Super Admin can enforce the policy", async () => {
    [admin] = await getDb().insert(accounts).values({
      username: "passkey_policy_admin", nama: "Policy Admin", passwordHash: "opaque-random",
      role: "SUPER_ADMIN", status: "AKTIF", approvalStatus: "DISETUJUI",
    }).returning();
    await addKey(false);
    await expect(setAccountPasskeyPolicy(admin, account.id, true)).rejects.toThrow("VALIDATION_FAILED");
    await getDb().update(passkeys).set({ lastUsedAt: new Date() }).where(eq(passkeys.accountId, account.id));
    expect(await setAccountPasskeyPolicy(admin, account.id, true)).toEqual({ passkeyRequired: true });
    expect(await getDb().select().from(auditLogs).where(eq(auditLogs.actorAccountId, admin.id))).toHaveLength(1);
    expect(await setAccountPasskeyPolicy(admin, account.id, false)).toEqual({ passkeyRequired: false });
  });
  it("does not allow a Super Admin to change the policy of another Super Admin", async () => {
    [admin] = await getDb().insert(accounts).values({
      username: "passkey_policy_admin", nama: "Policy Admin", passwordHash: "opaque-random",
      role: "SUPER_ADMIN", status: "AKTIF", approvalStatus: "DISETUJUI",
    }).returning();
    [account] = await getDb().update(accounts).set({ role: "SUPER_ADMIN" }).where(eq(accounts.id, account.id)).returning();
    await expect(setAccountPasskeyPolicy(admin, account.id, true)).rejects.toThrow("FORBIDDEN");
  });
});
