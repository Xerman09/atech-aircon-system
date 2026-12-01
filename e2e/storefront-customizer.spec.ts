import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "Glacier Aircon Customizer";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `glacier-${suffix}`;
  ownerEmail = `glacier-${suffix}@example.ph`;

  const res = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Elena Gomez",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Taguig",
      barangay: "BGC",
      subscription_plan: "free",
      accept_terms: true,
    },
  });
  expect(res.status(), `Failed to seed tenant: ${await res.text()}`).toBe(201);
});

test.describe("Phase 7 — Tenant Storefront & Customizer", () => {
  test("tenant admin customizes tagline, rates, catalog, and sees live storefront updates", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    // Open Storefront Customizer
    await page.getByRole("link", { name: /Storefront Customizer/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin/settings$`));
    await expect(page.getByRole("heading", { name: /Customize Your Public Storefront/i })).toBeVisible();

    // Update tagline and hours
    await page.getByLabel("Storefront Tagline").fill("24/7 certified aircon cleaning and inverter sales.");
    await page.getByLabel("Business Hours").fill("Mon-Sun, 7:00 AM - 8:00 PM");

    // Add a service rate
    await page.getByRole("button", { name: /Add service rate/i }).click();
    await page.getByLabel("Service Name").fill("Split-Type Deep Clean");
    await page.getByLabel(/Price \(PHP\)/i).first().fill("1450");

    // Add an AC unit
    await page.getByRole("button", { name: /Add AC unit/i }).click();
    await page.getByLabel("Brand", { exact: true }).fill("Daikin");
    await page.getByLabel("Model").fill("D-Smart 1.5HP");
    await page.getByLabel(/Price \(PHP\)/i).nth(1).fill("39500");

    // Save settings
    await page.getByRole("button", { name: /Save storefront settings/i }).click();
    await expect(page.getByRole("status")).toContainText(/Storefront settings saved/i);

    // Visit public storefront and verify updates + formatted currency + no horizontal overflow
    await page.goto(`/sites/${tenantSlug}`);
    await expect(page.getByText("24/7 certified aircon cleaning and inverter sales.")).toBeVisible();
    await expect(page.getByText("Split-Type Deep Clean")).toBeVisible();
    await expect(page.getByText("₱1,450.00", { exact: true })).toBeVisible();
    await expect(page.getByText("Services from ₱1,450.00")).toBeVisible();
    await expect(page.getByText("D-Smart 1.5HP")).toBeVisible();
    await expect(page.getByText("₱39,500.00", { exact: true })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
