import { test, expect } from "@playwright/test";

/**
 * Visitor-facing admin checks run everywhere.
 * Signed-in checks run only when E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD are set.
 * They are read-only: no content is created or changed.
 */
test.describe("admin access control", () => {
  const adminPaths = ["/admin", "/admin/bookings", "/admin/releases", "/admin/media", "/admin/users", "/admin/settings", "/admin/seo", "/admin/activity"];

  for (const path of adminPaths) {
    test(`visitor is sent to sign-in from ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/admin\/login/);
      await expect(page.locator("input[name='password']")).toBeVisible();
    });
  }

  test("visitor gets a 401 from admin APIs", async ({ request }) => {
    const upload = await request.post("/api/admin/upload", { multipart: { alt: "x" } });
    expect(upload.status()).toBe(401);

    const generic = await request.get("/api/admin/users");
    expect([401, 404, 405]).toContain(generic.status());
  });

  test("wrong credentials do not sign in", async ({ page }) => {
    await page.goto("/admin/login", { waitUntil: "domcontentloaded" });
    await page.locator("input[name='email']").fill("nobody@example.com");
    await page.locator("input[name='password']").fill("definitely-not-the-password");
    await page.locator("button[type='submit']").click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.locator(".admin-alert--error")).toBeVisible({ timeout: 10_000 });
  });
});

const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

test.describe("admin signed-in smoke", () => {
  test.skip(!email || !password, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run signed-in admin checks.");

  test("owner can sign in and open the dashboard", async ({ page }) => {
    await page.goto("/admin/login", { waitUntil: "domcontentloaded" });
    await page.locator("input[name='email']").fill(email!);
    await page.locator("input[name='password']").fill(password!);
    await page.locator("button[type='submit']").click();
    await expect(page).toHaveURL(/\/admin(\?.*)?$/, { timeout: 15_000 });
    await expect(page.locator(".admin-nav")).toBeVisible();
    await page.goto("/admin/bookings", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toContainText(/Booking desk/i);
    await page.goto("/admin/media", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toContainText(/Media library/i);
  });
});
