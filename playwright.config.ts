import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests for the two-minute demo path and the spec's acceptance list.
 * Uses the Chrome already installed on this computer (no browser download).
 * Reuses a running `npm run dev`, or starts one.
 * `npm run e2e:prod` instead builds the app and tests the production server (what Vercel runs).
 */
const PROD = process.env.E2E_PROD === "1";
const BASE = PROD ? "http://localhost:3100" : "http://localhost:3000";
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 45_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? BASE,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" }, grepInvert: /@phone/ },
    { name: "phone-360", use: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, channel: "chrome" }, grep: /@phone/ },
  ],
  webServer: {
    command: PROD ? "npm run build && npm run start -- -p 3100" : "npm run dev",
    url: BASE,
    reuseExistingServer: !PROD,
    timeout: 240_000,
  },
});
