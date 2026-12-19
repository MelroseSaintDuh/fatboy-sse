#!/usr/bin/env node
/**
 * WCAG A/AA scan of the public pages with axe-core.
 * Usage: node scripts/axe-scan.mjs [baseUrl] [path ...]
 * Needs Playwright browsers installed (`npx playwright install chromium`).
 * On minimal Linux containers also set LD_LIBRARY_PATH if system libraries are missing.
 */
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const base = (process.argv[2] || process.env.E2E_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const argsPaths = process.argv.slice(3);
const paths = argsPaths.length ? argsPaths : ["/", "/music", "/videos", "/social", "/events", "/story", "/press", "/booking", "/privacy"];
const args = ["--no-sandbox", "--disable-dev-shm-usage", ...(process.env.PW_SINGLE_PROCESS ? ["--single-process", "--disable-gpu"] : [])];
let blockers = 0;

async function scanOnce(path) {
  const browser = await chromium.launch({ args });
  try {
    // Reduced motion keeps the DOM stable for the scan; optional media blocking helps tiny containers.
    const context = await browser.newContext({ reducedMotion: "reduce" });
    if (process.env.AXE_BLOCK_MEDIA) {
      await context.route("**/*", (route) => (route.request().resourceType() === "image" ? route.abort() : route.continue()));
    }
    const page = await context.newPage();
    const response = await page.goto(base + path, { waitUntil: "load", timeout: 30_000 });
    await page.waitForTimeout(400);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    return { status: response?.status(), serious: results.violations.filter((v) => v.impact === "critical" || v.impact === "serious") };
  } finally {
    await browser.close();
  }
}

for (const path of paths) {
  let result;
  let lastError;
  // Single-process containers can drop a browser mid-navigation; retry the page fresh.
  for (let attempt = 1; attempt <= 3 && !result; attempt++) {
    try {
      result = await scanOnce(path);
    } catch (error) {
      lastError = error;
    }
  }
  if (!result) {
    console.log(`${path} ERROR: ${String(lastError).slice(0, 160)}`);
    blockers += 1;
    continue;
  }
  blockers += result.serious.length;
  console.log(`${path} [${result.status}] serious/critical: ${result.serious.length}`);
  for (const v of result.serious) {
    console.log(`  - ${v.id} (${v.impact}, ${v.nodes.length} node(s)): ${v.help}`);
    for (const n of v.nodes.slice(0, 3)) {
      console.log(`      ${n.target.join(" ")} :: ${(n.failureSummary || "").replace(/\n/g, " ").slice(0, 220)}`);
    }
  }
}

console.log(blockers === 0 ? "PASS: no serious or critical axe violations." : `FAIL: ${blockers} serious/critical violation group(s).`);
process.exit(blockers === 0 ? 0 : 1);
