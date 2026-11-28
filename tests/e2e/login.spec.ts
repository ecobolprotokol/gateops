import { test, expect } from "@playwright/test";

test.describe("Login flow", () => {
  test("should show login page", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("text=GATEOPS")).toBeVisible();
    await expect(page.locator('input[id="username"]')).toBeVisible();
    await expect(page.locator('input[id="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("should show validation error for empty fields", async ({ page }) => {
    await page.goto("/login");
    await page.click('button[type="submit"]');
    await expect(page.locator('[role="alert"]')).toBeVisible();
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

test.describe("Registration Persit", () => {
  test("should show registration page", async ({ page }) => {
    await page.goto("/registrasi-persit");
    await expect(page.locator("text=Registrasi Keluarga (Persit)")).toBeVisible();
    await expect(page.locator('input[id="nrp"]')).toBeVisible();
    await expect(page.locator('input[id="nama"]')).toBeVisible();
    await expect(page.locator('input[id="username"]')).toBeVisible();
    await expect(page.locator('input[id="password"]')).toBeVisible();
  });
});