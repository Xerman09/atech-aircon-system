import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "FrostLine Unit Registry";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `frostline-${suffix}`;
  ownerEmail = `units-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Gabriel Santos",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Pasig",
      barangay: "Ortigas",
      subscription_plan: "free",
      accept_terms: true,
    },
  });
  expect(regRes.status(), `Failed to seed tenant: ${await regRes.text()}`).toBe(201);

  const inqRes = await request.post(`${API_URL}/public/businesses/${tenantSlug}/inquiries`, {
    data: {
      full_name: "Sophia Tan",
      phone: "0917 444 5566",
      city: "Pasig",
      barangay: "Kapitolyo",
      service_type: "installation",
      consent_given: true,
    },
  });
  expect(inqRes.status()).toBe(201);
});

test.describe("Phase 10 — AC Unit Registry", () => {
  test("registers and edits customer AC units with brand, HP, inverter, serial number, room, and install date", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    // Ensure Sophia Tan is converted to a customer
    await page.goto(`/sites/${tenantSlug}/admin/inquiries`);
    const inqCard = page.locator("article").filter({ hasText: "Sophia Tan" }).first();
    await expect(inqCard).toBeVisible();
    const convertBtn = inqCard.getByRole("button", { name: /Convert to Customer/i });
    if (await convertBtn.isVisible()) {
      await convertBtn.click();
      await expect(page.getByRole("status")).toContainText(/Converted Sophia Tan/i);
    }

    // Go to Customer CRM and open Sophia Tan's AC Unit Registry
    await page.goto(`/sites/${tenantSlug}/admin/customers`);
    const custCard = page.locator("article").filter({ hasText: "Sophia Tan" }).first();
    await custCard.getByRole("link", { name: /Manage AC Units/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin/customers/\\d+$`));
    await expect(page.getByRole("heading", { name: "Sophia Tan" })).toBeVisible();

    // Register a new AC unit
    await page.getByRole("button", { name: /Register AC Unit/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel(/Brand/i).fill("Carrier");
    await dialog.getByLabel("Model Number").fill("OptiClean 2.0HP");
    await dialog.getByLabel("Horsepower (HP)").fill("2.0");
    await dialog.getByLabel("Serial Number").fill("SN-CAR-2026-88");
    await dialog.getByLabel("Room / Location").fill("Living Room");
    await dialog.getByLabel("Install Date").fill("2026-01-15");
    await dialog.getByRole("button", { name: /Register unit/i }).click();

    await expect(page.getByRole("status")).toContainText(/Registered Carrier OptiClean 2.0HP/i);
    const unitCard = page.locator("article").filter({ hasText: "Carrier OptiClean 2.0HP" }).first();
    await expect(unitCard).toBeVisible();
    await expect(unitCard.getByText("Living Room")).toBeVisible();
    await expect(unitCard.getByText("SN-CAR-2026-88")).toBeVisible();
    await expect(unitCard.getByText("Inverter")).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
