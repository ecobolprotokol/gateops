import { test, expect } from "@playwright/test";

test.describe("Login flow", () => {
  test("should show login page", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1, name: "Masuk ke GATEOPS" })).toBeVisible();
    await expect(page.getByText("GATEOPS", { exact: true })).toBeVisible();
    await expect(page.locator('input[id="username"]')).toBeVisible();
    await expect(page.locator('input[id="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("should show validation error for empty fields", async ({ page }) => {
    await page.goto("/login");
    await page.click('button[type="submit"]');
    await expect(page.getByRole("alert").filter({ hasText: "Username dan password wajib diisi." })).toBeVisible();
  });
});

test.describe("Setup page", () => {
  test("should show setup page when no Super Admin exists", async ({ page }) => {
    await page.goto("/setup");
    await expect(page.locator("text=Setup Super Admin Pertama")).toBeVisible();
    await expect(page.locator('input[id="code"]')).toBeVisible();
    await expect(page.locator('input[id="nama"]')).toBeVisible();
    await expect(page.locator('input[id="username"]')).toBeVisible();
    await expect(page.locator('input[id="password"]')).toBeVisible();
  });
});

test.describe("Registration Keluarga", () => {
  test("should show registration page", async ({ page }) => {
    await page.goto("/registrasi-keluarga");
    await expect(page.getByText("Registrasi Keluarga", { exact: true })).toBeVisible();
    await expect(page.locator('input[id="nrp"]')).toBeVisible();
    await expect(page.locator('input[id="nama"]')).toBeVisible();
    await expect(page.locator('input[id="username"]')).toBeVisible();
    await expect(page.locator('input[id="password"]')).toBeVisible();
  });
});

test("passkey login requests a discoverable credential", async ({ page }) => {
  await page.route("**/api/auth/passkey/login", async route => {
    expect(route.request().method()).toBe("POST");
    expect(route.request().postDataJSON()).toEqual({ action: "options" });
    await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Passkey unavailable" }) });
  });
  await page.goto("/login");
  const button = page.getByRole("button", { name: "Masuk dengan Passkey" });
  await expect(button).toBeVisible();
  const request = page.waitForRequest(req => req.url().endsWith("/api/auth/passkey/login") && req.method() === "POST");
  await button.click();
  await request;
  await expect(button).toBeEnabled();
  await expect(page.locator('input[id="password"]')).toBeVisible();
});


test("registers and authenticates a passkey using a virtual authenticator", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Requires Chromium CDP");
  test.setTimeout(120000);
  const { getDb } = await import("../../server/db/client");
  const { accounts, passkeys } = await import("../../server/db/schema");
  const { hashPassword } = await import("../../server/auth/crypto");
  const { eq } = await import("drizzle-orm");
  const db = getDb();
  const username = "passkey_e2e_" + Date.now();
  const password = "Passkey-e2e-test-password";
  const [account] = await db.insert(accounts).values({
    username, nama: "Passkey E2E", passwordHash: await hashPassword(password),
    role: "SUPER_ADMIN", status: "AKTIF", approvalStatus: "DISETUJUI",
  }).returning();
  const cdp = await context.newCDPSession(page);
  try {
    await cdp.send("WebAuthn.enable");
    await cdp.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2", transport: "internal", hasResidentKey: true,
        hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true,
      },
    });
    await page.goto("/login");
    await page.locator("#username").fill(username);
    await page.locator("#password").fill(password);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/komando/, { timeout: 30000 });
    await page.goto("/pengaturan");
    await page.locator("#passkey-password").fill(password);
    await page.getByRole("button", { name: "Daftarkan Passkey" }).click();
    await expect(page.getByText("1 passkey terdaftar", { exact: true })).toBeVisible({ timeout: 30000 });
    expect(await db.select().from(passkeys).where(eq(passkeys.accountId, account.id))).toHaveLength(1);
    await context.clearCookies();
    await page.goto("/login");
    await page.getByRole("button", { name: "Masuk dengan Passkey" }).click();
    await expect(page).toHaveURL(/\/komando/, { timeout: 30000 });
    const [key] = await db.select().from(passkeys).where(eq(passkeys.accountId, account.id));
    expect(key.lastUsedAt).not.toBeNull();
  } finally {
    await cdp.send("WebAuthn.disable").catch(() => undefined);
    await cdp.detach().catch(() => undefined);
    await db.delete(accounts).where(eq(accounts.id, account.id));
  }
});
