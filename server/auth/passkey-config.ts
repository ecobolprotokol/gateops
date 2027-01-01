import "server-only";

export function getPasskeyConfig() {
  const configuredOrigin = process.env.PASSKEY_ORIGIN;
  if (!configuredOrigin) throw new Error("PASSKEY_ORIGIN is required");
  const url = new URL(configuredOrigin);
  const local = process.env.NODE_ENV !== "production" && url.hostname === "localhost";
  if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
      url.origin !== configuredOrigin || url.username || url.password) {
    throw new Error("PASSKEY_ORIGIN must be an exact HTTPS origin");
  }
  // Keep credentials scoped to the configured application host.
  return { rpName: "GateOps", rpID: url.hostname, origin: url.origin };
}

export function isTrustedPasskeyOrigin(request: Request): boolean {
  return request.headers.get("origin") === getPasskeyConfig().origin;
}

export function passkeyUserHandle(accountId: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(accountId);
}
