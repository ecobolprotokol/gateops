import { test, expect } from "@playwright/test";

test("login exposes only Passkey authentication", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Masuk ke GATEOPS" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Masuk dengan Passkey" })).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await expect(page.locator('input[name="username"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Masuk dengan Passkey" })).toBeDisabled();
  await expect(page.getByText("Hubungi Super Admin untuk pemulihan akun.")).toBeVisible();
});

test("Passkey login requests credentials for the entered username", async ({ page }) => {
  await page.route("**/api/auth/passkey/login", async route => {
    expect(route.request().method()).toBe("POST");
    expect(route.request().postDataJSON()).toEqual({ action: "options", username: "test.user" });
    await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Passkey unavailable" }) });
  });
  await page.goto("/login");
  const button = page.getByRole("button", { name: "Masuk dengan Passkey" });
  await expect(button).toBeVisible();
  await expect(button).toBeDisabled();
  await page.getByLabel("Username akun").fill("test.user");
  await expect(button).toBeEnabled();
  const request = page.waitForRequest(req => req.url().endsWith("/api/auth/passkey/login") && req.method() === "POST");
  await button.click();
  await request;
  await expect(page.getByRole("alert").filter({ hasText: /^Passkey unavailable$/ })).toBeVisible();
  await expect(button).toBeEnabled();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
});

test("initial Super Admin setup does not request a password", async ({ page }) => {
  await page.route("**/api/setup/check", route => route.fulfill({
    status: 200, contentType: "application/json", body: JSON.stringify({ hasSuperAdmin: false }),
  }));
  await page.goto("/setup");
  await expect(page.getByRole("heading", { name: "Setup Super Admin Pertama" })).toBeVisible();
  await expect(page.locator('input[id="code"]')).toBeVisible();
  await expect(page.locator('input[id="nama"]')).toBeVisible();
  await expect(page.locator('input[id="username"]')).toBeVisible();
  await expect(page.locator('input[id="password"]')).toHaveCount(0);
});

test("family registration does not request a password", async ({ page }) => {
  await page.goto("/registrasi-keluarga");
  await expect(page.getByText("Registrasi Keluarga", { exact: true })).toBeVisible();
  await expect(page.locator('input[id="nrp"]')).toBeVisible();
  await expect(page.locator('input[id="nama"]')).toBeVisible();
  await expect(page.locator('input[id="username"]')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
});
