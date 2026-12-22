import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests. They use an installed browser (Edge locally, Chrome on
 * GitHub's runners), so no browser download is needed.
 *   npm run build && npm run test:e2e
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: "list",
  use: { baseURL, channel: process.env.CI ? "chrome" : "msedge", locale: "en-PK", timezoneId: "Asia/Karachi", trace: "retain-on-failure" },
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "npm start", url: `${baseURL}/api/health`, reuseExistingServer: true, timeout: 60_000 },
});
