import { beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
vi.mock("server-only", () => ({}));
import { getDb, authChallenges } from "../../server/db";
import { storePasskeyChallenge, consumePasskeyChallenge } from "../../server/auth/passkey-challenges";

describe("Passkey challenge security", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = "postgresql://gateops:gateops@localhost:5432/gateops";
  });

  it("rejects mismatched binding and purpose without consuming the challenge", async () => {
    const id = await storePasskeyChallenge("challenge-binding", "authentication", "browser-a", null);
    try {
      expect(await consumePasskeyChallenge(id, "authentication", "browser-b", null)).toBeNull();
      expect(await consumePasskeyChallenge(id, "registration", "browser-a", "00000000-0000-4000-8000-000000000001")).toBeNull();
      expect(await consumePasskeyChallenge(id, "authentication", "browser-a", null)).toBe("challenge-binding");
      expect(await consumePasskeyChallenge(id, "authentication", "browser-a", null)).toBeNull();
    } finally {
      await getDb().delete(authChallenges).where(eq(authChallenges.id, id));
    }
  });

  it("allows only one concurrent consumption", async () => {
    const id = await storePasskeyChallenge("challenge-race", "authentication", "browser-a", null);
    try {
      const results = await Promise.all([
        consumePasskeyChallenge(id, "authentication", "browser-a", null),
        consumePasskeyChallenge(id, "authentication", "browser-a", null),
      ]);
      expect(results.filter(value => value === "challenge-race")).toHaveLength(1);
      expect(results.filter(value => value === null)).toHaveLength(1);
    } finally {
      await getDb().delete(authChallenges).where(eq(authChallenges.id, id));
    }
  });

  it("rejects expired challenges", async () => {
    const id = await storePasskeyChallenge("challenge-expired", "authentication", "browser-a", null);
    try {
      await getDb().update(authChallenges).set({ expiresAt: new Date(Date.now() - 60000) }).where(eq(authChallenges.id, id));
      expect(await consumePasskeyChallenge(id, "authentication", "browser-a", null)).toBeNull();
    } finally {
      await getDb().delete(authChallenges).where(eq(authChallenges.id, id));
    }
  });

  it("rejects malformed identifiers and missing registration account", async () => {
    expect(await consumePasskeyChallenge("invalid", "authentication", "browser-a", null)).toBeNull();
    await expect(storePasskeyChallenge("challenge", "registration", "session-a", null)).rejects.toThrow();
  });
});
