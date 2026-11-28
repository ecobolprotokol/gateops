import { test, expect } from "@playwright/test";

test.describe("Login flow", () => {
  test("should show login page", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("h1")).toContainText("GATEOPS");
    await expect(page.locator('input[name="username"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("should show validation error for empty fields", async ({ page }) => {
    await page.goto("/login");
    await page.click('button[type="submit"]');
    await expect(page.locator("text=Username dan password wajib diisi")).toBeVisible();
  });
});

test.describe("Setup page", () => {
  test("should redirect to login if Super Admin exists", async ({ page }) => {
    await page.goto("/setup");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("Registration Persit", () => {
  test("should show registration page", async ({ page }) => {
    await page.goto("/registrasi-persit");
    await expect(page.locator("h1")).toContainText("Registrasi Keluarga");
    await expect(page.locator('input[name="nrp"]')).toBeVisible();
    await expect(page.locator('input[name="nama"]')).toBeVisible();
    await expect(page.locator('input[name="username"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
  });
});