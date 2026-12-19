import { test, expect } from "@playwright/test";

test.describe("booking desk", () => {
  test("empty submit shows field errors and never claims a booking is confirmed", async ({ page }) => {
    await page.goto("/booking", { waitUntil: "load" });
    await page.locator(".booking-form button[type='submit']").click();
    await expect(page.locator(".field__error").first()).toBeVisible();
    await expect(page.locator(".form-alert")).toContainText(/fix the highlighted fields/i);
    await expect(page.locator(".booking-success")).toHaveCount(0);
  });

  test("typed values survive a validation error", async ({ page }) => {
    await page.goto("/booking", { waitUntil: "load" });
    const form = page.locator(".booking-form");
    await form.locator("[name='name']").fill("E2E Tester");
    await form.locator("[name='email']").fill("e2e@example.com");
    await page.waitForTimeout(2800); // pass the anti-spam timing gate
    await form.locator("button[type='submit']").click();
    await expect(page.locator(".form-alert")).toBeVisible({ timeout: 10_000 });
    await expect(form.locator("[name='name']")).toHaveValue("E2E Tester");
    await expect(form.locator("[name='email']")).toHaveValue("e2e@example.com");
    // No success panel because required fields are still missing.
    await expect(page.locator(".booking-success")).toHaveCount(0);
  });

  test("page states that an inquiry is not a confirmed booking", async ({ page }) => {
    await page.goto("/booking", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/not a confirmed booking|does not confirm/i);
  });
});
