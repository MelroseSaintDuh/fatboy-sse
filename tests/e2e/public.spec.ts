import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PUBLIC_ROUTES: Array<{ path: string; heading: RegExp }> = [
  { path: "/", heading: /FATBOY/i },
  { path: "/music", heading: /catalogue/i },
  { path: "/videos", heading: /tape library/i },
  { path: "/social", heading: /straight from the source/i },
  { path: "/events", heading: /on the calendar/i },
  { path: "/story", heading: /Irvington made/i },
  { path: "/press", heading: /press room/i },
  { path: "/booking", heading: /book the next one/i },
  { path: "/privacy", heading: /what this channel stores/i },
];

test.describe("public pages", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.path} renders a heading and replies 200`, async ({ page }) => {
      const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.locator("h1").first()).toContainText(route.heading);
    });
  }

  test("home links through to a release page", async ({ page }) => {
    await page.goto("/music", { waitUntil: "domcontentloaded" });
    const firstRelease = page.locator("a[href^='/music/']").first();
    await expect(firstRelease).toBeVisible();
    await firstRelease.click();
    await expect(page).toHaveURL(/\/music\/[a-z0-9-]+$/);
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("unknown routes show the 404 page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist", { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("link", { name: /home|back/i }).first()).toBeVisible();
  });

  test("robots, sitemap and health endpoints respond", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");

    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    const body = await health.json();
    expect(body.ok).toBe(true);
    expect(body.database).toBeTruthy();
    expect(body.integrations.database).toBe(true);
  });

  test("no horizontal overflow on a phone viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/", "/music", "/videos", "/booking"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} overflows horizontally by ${overflow}px`).toBeLessThanOrEqual(1);
    }
  });
});

test.describe("accessibility (axe)", () => {
  const pagesToScan = ["/", "/music", "/videos", "/social", "/events", "/story", "/press", "/booking", "/privacy"];

  for (const path of pagesToScan) {
    test(`${path} has no serious or critical axe violations`, async ({ page }) => {
      await page.goto(path, { waitUntil: "load" });
      await page.waitForTimeout(400);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const blockers = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
      expect(
        blockers.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help })),
      ).toEqual([]);
    });
  }
});
