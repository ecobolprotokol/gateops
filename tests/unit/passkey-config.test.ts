import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { getPasskeyConfig, isTrustedPasskeyOrigin, passkeyUserHandle } from "@/server/auth/passkey-config";

afterEach(() => vi.unstubAllEnvs());

describe("passkey configuration", () => {
  it("requires explicit origin configuration", () => {
    vi.stubEnv("PASSKEY_ORIGIN", "");
    expect(() => getPasskeyConfig()).toThrow();
  });
  it.each(["http://gateops.example", "https://gateops.example/path", "https://gateops.example/", "https://user:password@gateops.example"])("rejects invalid origin %s", origin => {
    vi.stubEnv("PASSKEY_ORIGIN", origin);
    expect(() => getPasskeyConfig()).toThrow();
  });
  it("scopes credentials to the exact HTTPS host", () => {
    vi.stubEnv("PASSKEY_ORIGIN", "https://gateops.example");
    expect(getPasskeyConfig()).toEqual({
      rpName: "GateOps", rpID: "gateops.example", origin: "https://gateops.example",
      expectedOrigins: ["https://gateops.example"],
    });
    for (const origin of ["https://evil.example", "https://sub.gateops.example", "null"]) {
      expect(isTrustedPasskeyOrigin(new Request("https://gateops.example", { headers: { origin } }))).toBe(false);
    }
    expect(isTrustedPasskeyOrigin(new Request("https://gateops.example"))).toBe(false);
    expect(isTrustedPasskeyOrigin(new Request("https://gateops.example", { headers: { origin: "https://gateops.example" } }))).toBe(true);
  });
  it("allows only explicitly configured Android signing certificates", () => {
    vi.stubEnv("PASSKEY_ORIGIN", "https://gateops.example");
    vi.stubEnv("PASSKEY_ANDROID_CERT_SHA256", "AA:".repeat(31) + "AA");
    const config = getPasskeyConfig();
    expect(config.expectedOrigins).toHaveLength(2);
    expect(config.expectedOrigins[0]).toBe("https://gateops.example");
    expect(config.expectedOrigins[1]).toMatch(/^android:apk-key-hash:[A-Za-z0-9_-]+$/);
    vi.stubEnv("PASSKEY_ANDROID_CERT_SHA256", "not-a-fingerprint");
    expect(() => getPasskeyConfig()).toThrow();
  });
  it("uses a stable account-specific user handle", () => {
    expect(Array.from(passkeyUserHandle("account-a"))).toEqual(Array.from(passkeyUserHandle("account-a")));
    expect(Array.from(passkeyUserHandle("account-a"))).not.toEqual(Array.from(passkeyUserHandle("account-b")));
  });
});
