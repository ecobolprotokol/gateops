import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { getDb, accounts, passkeys, auditLogs } from "../../server/db";
import type { Account } from "../../server/db/schema";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  begin: vi.fn(async () => ({ challengeId: "mock-challenge", options: {} })),
  finish: vi.fn(async () => true),
}));
vi.mock("server-only", () => ({}));
vi.mock("../../server/auth/session", () => ({ getSession: mocks.getSession, checkRateLimit: async () => ({ allowed: true }) }));
vi.mock("../../server/auth/passkey-authentication", () => ({
  beginPasskeyReauthentication: mocks.begin,
  finishPasskeyReauthentication: mocks.finish,
}));
vi.mock("../../server/auth/passkey-config", () => ({ isTrustedPasskeyOrigin: () => true }));
import { POST } from "../../app/api/auth/passkey/revoke/route";

describe("Passkey revocation database protection", () => {
  let account: Account;
  beforeEach(async () => {
    process.env.DATABASE_URL = "postgresql://gateops:gateops@localhost:5432/gateops";
    [account] = await getDb().insert(accounts).values({
      username: "passkey_revoke_test", nama: "Passkey Test", passwordHash: "opaque-random",
      role: "SUPER_ADMIN", status: "AKTIF", approvalStatus: "DISETUJUI", mustChangePassword: false,
    }).returning();
    mocks.getSession.mockResolvedValue({ account, session: { id: "test-session" } });
    mocks.begin.mockClear();
    mocks.finish.mockClear();
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    if (account) await getDb().delete(accounts).where(eq(accounts.id, account.id));
  });
  async function addKey(id: string) {
    await getDb().insert(passkeys).values({ id, accountId: account.id, publicKey: "test", deviceType: "singleDevice", backedUp: false });
  }
  async function revoke(id: string) {
    const request = (body: object) => POST(new Request("https://gateops.example/api/auth/passkey/revoke", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...body }),
    }));
    const options = await request({ action: "reauth-options" });
    expect(options.status).toBe(200);
    return request({ action: "reauth-verify", challengeId: "mock-challenge", response: { id: "assertion" } });
  }
  it("rejects removal of the last credential without a successful audit", async () => {
    await addKey("revoke-test-a");
    expect((await revoke("revoke-test-a")).status).toBe(409);
    expect(await getDb().select().from(passkeys).where(eq(passkeys.accountId, account.id))).toHaveLength(1);
    expect(await getDb().select().from(auditLogs).where(eq(auditLogs.actorAccountId, account.id))).toHaveLength(0);
  });
  it("protects the last tested credential when Passkey policy is required", async () => {
    [account] = await getDb().update(accounts).set({ role: "PERSONEL", passkeyRequired: true }).where(eq(accounts.id, account.id)).returning();
    mocks.getSession.mockResolvedValue({ account, session: { id: "test-session" } });
    await addKey("revoke-test-a");
    await addKey("revoke-test-b");
    await getDb().update(passkeys).set({ lastUsedAt: new Date() }).where(eq(passkeys.id, "revoke-test-a"));
    expect((await revoke("revoke-test-a")).status).toBe(409);
    await getDb().update(passkeys).set({ lastUsedAt: new Date() }).where(eq(passkeys.id, "revoke-test-b"));
    expect((await revoke("revoke-test-a")).status).toBe(200);
  });
  it("serializes concurrent revocations and records only one successful removal", async () => {
    await addKey("revoke-test-a");
    await addKey("revoke-test-b");
    const responses = await Promise.all([revoke("revoke-test-a"), revoke("revoke-test-b")]);
    expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
    expect(await getDb().select().from(passkeys).where(eq(passkeys.accountId, account.id))).toHaveLength(1);
    const logs = await getDb().select().from(auditLogs).where(eq(auditLogs.actorAccountId, account.id));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ action: "PASSKEY_REVOKED", metadata: { revokedPasskeyCount: 1 } });
  });
});
