import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright config for end-to-end tests against a running Vite dev server.
 * Run with: `bun run test:e2e` (after `bunx playwright install chromium`).
 *
 * Required env vars (see tests/e2e/README.md):
 *   E2E_BASE_URL              defaults to http://localhost:8080
 *   E2E_PATIENT_EMAIL / E2E_PATIENT_PASSWORD
 *   E2E_DOCTOR_EMAIL  / E2E_DOCTOR_PASSWORD
 *   (the two accounts must share at least one appointment in status 'confirmed' or 'completed')
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:8080",
    viewport: { width: 1280, height: 1800 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: process.env.E2E_NO_WEBSERVER
    ? undefined
    : {
        command: "bun run dev",
        url: process.env.E2E_BASE_URL ?? "http://localhost:8080",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
