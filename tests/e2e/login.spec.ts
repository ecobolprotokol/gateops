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
