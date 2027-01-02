import { describe, expect, it } from "vitest";
import { getTableName } from "drizzle-orm";
import { accounts, sessions, passkeys, auditLogs, news, newsMedia, newsReads } from "../../server/db/schema";

describe("shared administrative schema compatibility", () => {
  it("retains the shared identity and authentication exports", () => {
    expect(getTableName(accounts)).toBe("accounts");
    expect(getTableName(sessions)).toBe("sessions");
    expect(getTableName(passkeys)).toBe("passkeys");
  });

  it("retains distinct audit and Connect table exports", () => {
    const names = [auditLogs, news, newsMedia, newsReads].map(table => getTableName(table));
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain("news");
  });
});
