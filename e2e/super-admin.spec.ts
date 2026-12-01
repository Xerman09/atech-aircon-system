import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";
const SUPER_EMAIL = process.env.E2E_SUPER_ADMIN_EMAIL ?? "e2e-super@atech.local";
const SUPER_PASSWORD = process.env.E2E_SUPER_ADMIN_PASSWORD ?? "SuperAdmin2026!";

let targetSlug = "";
let targetName = "";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  targetSlug = `sa-test-${suffix}`;
  targetName = `SA Test Aircon ${suffix}`;

  const res = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: targetName,
      slug: targetSlug,
      owner_name: "Ramon Cruz",
      email: `owner-${suffix}@example.ph`,
      password: "StrongPassword123!",
      phone: "09171234567",
      city: "Pasig",
      barangay: "Kapitolyo",
      subscription_plan: "free",
      accept_terms: true,
    },
  });
  expect(res.status(), `Failed to seed tenant for super-admin test: ${await res.text()}`).toBe(201);
});

test.describe("Phase 6 — ATech Super Admin Portal", () => {
  test("signs in, views metrics, approves pending tenant, updates subscription, and suspends", async ({
    page,
    viewport,
  }) => {
    await page.goto("/super-admin");
    await expect(page).toHaveURL(/\/super-admin\/login$/);

    await page.getByLabel("Email address").fill(SUPER_EMAIL);
    await page.getByLabel("Password", { exact: true }).fill(SUPER_PASSWORD);
    await page.getByRole("button", { name: /Sign in as Super Admin/i }).click();

    await expect(page).toHaveURL(/\/super-admin$/);
    await expect(page.getByRole("heading", { name: /Registered Businesses & Platform Metrics/i })).toBeVisible();
    await expect(page.getByText("Total Businesses")).toBeVisible();

    // Verify no horizontal overflow
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Search for the newly registered pending tenant
    const search = page.getByLabel("Search businesses");
    await search.fill(targetSlug);
    await expect(page).toHaveURL(new RegExp(`q=${targetSlug}`));

    const isDesktop = (viewport?.width ?? 1440) >= 1024;
    const container = isDesktop
      ? page.locator("table tbody tr").filter({ hasText: targetName }).first()
      : page.locator("article").filter({ hasText: targetName }).first();

    await expect(container).toBeVisible();
    await expect(container.getByText("Pending")).toBeVisible();

    // 1. Approve pending business
    await container.getByRole("button", { name: /^Approve$/i }).click();
    await expect(page.getByRole("status")).toContainText(new RegExp(`${targetName} is now active`));
    await expect(container.getByText("Active")).toBeVisible();

    // 2. Update subscription via modal
    await container.getByRole("button", { name: /^Plan$/i }).click();
    const subDialog = page.getByRole("dialog");
    await expect(subDialog).toBeVisible();
    await subDialog.getByRole("button", { name: /Subscription Plan/i }).click();
    await subDialog.getByRole("option", { name: "pro" }).click();
    await subDialog.getByRole("button", { name: /Billing Status/i }).click();
    await subDialog.getByRole("option", { name: "active" }).click();
    await subDialog.getByRole("button", { name: /Save subscription/i }).click();
    await expect(page.getByRole("status")).toContainText(/Updated subscription/i);

    // 3. Suspend business with reason
    await container.getByRole("button", { name: /^Suspend$/i }).click();
    const suspendDialog = page.getByRole("dialog");
    await expect(suspendDialog).toBeVisible();
    await suspendDialog.getByLabel(/Suspension reason/i).fill("E2E suspension check");
    await suspendDialog.getByRole("button", { name: /Confirm suspend/i }).click();
    await expect(page.getByRole("status")).toContainText(/has been suspended/i);
    await expect(container.getByText("Suspended")).toBeVisible();

    // 4. Traverse live sidebar routes (Plans & Modules, Audit Logs, System Health)
    await page.goto("/super-admin/plans");
    await expect(page.getByRole("heading", { name: /Plans & Module Entitlements/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Edit Free$/i })).toBeVisible();

    await page.goto("/super-admin/audit-logs");
    await expect(page.getByRole("heading", { name: /Platform Audit Logs/i })).toBeVisible();

    await page.goto("/super-admin/settings");
    await expect(page.getByRole("heading", { name: /System Health & Controls/i })).toBeVisible();
    await expect(page.getByText("Database Engine")).toBeVisible();
  });
});
