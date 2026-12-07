import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT ?? "3002";
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

/**
 * E2E critical paths for tenant-app (path routing, *.localhost subdomain routing, httpOnly login, super-admin guard).
 * Needs the PHP API (port 8000) with a migrated dev database. Uses port 3002 by default to avoid colliding with dev servers on 3001.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // PHP's built-in dev server handles one connection at a time; parallel browsers would queue behind each other.
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "tablet-chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 } } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
  ],
  webServer: [
    {
      command: "php -S localhost:8000 -t ../api/public ../api/public/index.php",
      url: "http://localhost:8000/v1/health",
      reuseExistingServer: true,
      timeout: 60_000,
      env: {
        ...process.env,
        RATE_LIMIT_LOGIN_PER_15MIN: process.env.RATE_LIMIT_LOGIN_PER_15MIN ?? "1000",
        RATE_LIMIT_REGISTER_PER_HOUR: process.env.RATE_LIMIT_REGISTER_PER_HOUR ?? "1000",
        RATE_LIMIT_INQUIRY_PER_HOUR: process.env.RATE_LIMIT_INQUIRY_PER_HOUR ?? "1000",
      },
    },
    {
      command: `npx next dev -p ${port}`,
      url: baseURL,
      reuseExistingServer: Boolean(process.env.E2E_BASE_URL),
      timeout: 120_000,
    },
  ],
});
