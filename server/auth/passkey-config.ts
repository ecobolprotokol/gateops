import "server-only";

export function getAndroidAppCertFingerprints(): string[] {
  const configured = process.env.PASSKEY_ANDROID_CERT_SHA256?.trim();
  if (!configured) return [];
  return configured.split(",").map((value) => {
    const hex = value.trim().replace(/:/g, "").toUpperCase();
    if (!/^[0-9A-F]{64}$/.test(hex)) {
      throw new Error("PASSKEY_ANDROID_CERT_SHA256 must contain comma-separated SHA-256 certificate fingerprints");
    }
    return hex.match(/.{2}/g)!.join(":");
  });
}

export function getPasskeyConfig() {
  const configuredOrigin = process.env.PASSKEY_ORIGIN;
  if (!configuredOrigin) throw new Error("PASSKEY_ORIGIN is required");
  const url = new URL(configuredOrigin);
  const local = process.env.NODE_ENV !== "production" && url.hostname === "localhost";
  if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
      url.origin !== configuredOrigin || url.username || url.password) {
    throw new Error("PASSKEY_ORIGIN must be an exact HTTPS origin");
  }

  const androidOrigins = getAndroidAppCertFingerprints().map((fingerprint) => {
    const bytes = Buffer.from(fingerprint.replace(/:/g, ""), "hex");
    return `android:apk-key-hash:${bytes.toString("base64url")}`;
  });
  return {
    rpName: "GateOps",
    rpID: url.hostname,
    origin: url.origin,
    expectedOrigins: [url.origin, ...androidOrigins],
  };
}

export function isTrustedPasskeyOrigin(request: Request): boolean {
  return request.headers.get("origin") === getPasskeyConfig().origin;
}

export function passkeyUserHandle(accountId: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(accountId);
}
