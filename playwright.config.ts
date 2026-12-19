import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests target an already-built production server.
 * Locally: `npm run build && npm run start -- -p 3000`, then `npm run test:e2e`.
 * Against a deployed site: `E2E_BASE_URL=https://fatboy-sse.vercel.app npm run test:e2e`.
 */
const baseURL = process.env.E2E_BASE_URL || "http://localhost:3000";

// Containers without a user namespace or /dev/shm need these Chromium flags.
// PW_SINGLE_PROCESS=1 helps older sandboxes; unset it in ordinary CI.
const CHROMIUM_ARGS = [
  "--no-sandbox",
  "--disable-dev-shm-usage",
  ...(process.env.PW_SINGLE_PROCESS ? ["--single-process", "--disable-gpu"] : []),
];

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  timeout: 45_000,
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run start -- -p 3000 -H 127.0.0.1",
        url: "http://localhost:3000/api/health",
        reuseExistingServer: true,
        timeout: 60_000,
      },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], launchOptions: { args: CHROMIUM_ARGS } } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], launchOptions: { args: CHROMIUM_ARGS } } },
    { name: "mobile-webkit", use: { ...devices["iPhone 14"] } },
  ],
});
