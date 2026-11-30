import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "AeroBill HVAC Billing";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `aerobill-${suffix}`;
  ownerEmail = `billing-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Patricia Lim",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Pasig",
      barangay: "Ortigas Center",
      subscription_plan: "free",
      accept_terms: true,
    },
  });
  expect(regRes.status(), `Failed to seed tenant: ${await regRes.text()}`).toBe(201);

  const loginRes = await request.post(`${API_URL}/auth/login`, {
    data: { email: ownerEmail, password: ownerPassword, business_slug: tenantSlug },
  });
  expect(loginRes.status()).toBe(200);
  const token = (await loginRes.json()).data.token as string;
  const auth = { Authorization: `Bearer ${token}` };

  const custRes = await request.post(`${API_URL}/customers`, {
    headers: auth,
    data: { full_name: "Emerald Suites Ortigas", phone: "0917 333 4444", city: "Pasig" },
  });
  expect(custRes.status()).toBe(201);
});

test.describe("Phase 12 — Sales, Job Orders & Invoicing", () => {
  test("creates a multi-line invoice combining unit sale, servicing, and parts and verifies AR balance", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    await page.goto(`/sites/${tenantSlug}/admin/invoices`);
    await expect(page.getByRole("heading", { name: /Sales, Job Orders & Invoicing/i })).toBeVisible();

    await page.getByRole("button", { name: /Create Job Order \/ Invoice/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Line 1 (default Servicing): fill description and price
    await dialog.getByLabel(/Description/i).first().fill("Split-Type Installation & Piping");
    await dialog.getByLabel(/Unit Price/i).first().fill("4500");

    // Add Line 2: AC Unit Sale
    await dialog.getByRole("button", { name: /Add AC Unit Sale/i }).click();
    await dialog.getByLabel(/Description/i).nth(1).fill("Carrier 1.5HP Split Inverter");
    await dialog.getByLabel(/Unit Price/i).nth(1).fill("36000");
    await dialog.getByLabel(/Discount/i).nth(1).fill("1000");

    // Add Line 3: Parts / Freon
    await dialog.getByRole("button", { name: /Add Parts \/ Freon/i }).click();
    await dialog.getByLabel(/Description/i).nth(2).fill("Copper Tubing & Bracket Kit");
    await dialog.getByLabel(/Unit Price/i).nth(2).fill("1500");

    // Verify live calculated total: 4500 + (36000 - 1000) + 1500 = 41,000.00
    await expect(dialog.getByText(/₱41,000\.00/).first()).toBeVisible();

    await dialog.getByRole("button", { name: /Save Invoice/i }).click();

    await expect(page.getByRole("status")).toContainText(/Created Invoice INV-\d{4}-\d{4}/i);
    await expect(page.getByText("Emerald Suites Ortigas").first()).toBeVisible();
    await expect(page.getByText(/₱41,000\.00/).first()).toBeVisible();

    // Open invoice detail modal and verify line items
    const row = page.locator("tr").filter({ hasText: "Emerald Suites Ortigas" }).first();
    await row.getByRole("button", { name: /View/i }).click();

    const detailDialog = page.getByRole("dialog");
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog.getByText("Carrier 1.5HP Split Inverter")).toBeVisible();
    await expect(detailDialog.getByText("Split-Type Installation & Piping")).toBeVisible();
    await expect(detailDialog.getByText("Copper Tubing & Bracket Kit")).toBeVisible();

    await detailDialog.getByRole("button", { name: "Close", exact: true }).click();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});
