import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "Vertex Geotag HVAC";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `vertex-crm-${suffix}`;
  ownerEmail = `crm-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Dante Reyes",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Makati",
      barangay: "Poblacion",
      subscription_plan: "free",
      accept_terms: true,
    },
  });
  expect(regRes.status(), `Failed to seed tenant: ${await regRes.text()}`).toBe(201);

  const inqRes = await request.post(`${API_URL}/public/businesses/${tenantSlug}/inquiries`, {
    data: {
      full_name: "Bianca Lim",
      phone: "0917 654 3210",
      email: "bianca@example.ph",
      city: "Makati",
      barangay: "Bel-Air",
      service_type: "cleaning",
      message: "Convert me to a customer",
      consent_given: true,
    },
  });
  expect(inqRes.status(), `Failed to seed inquiry: ${await inqRes.text()}`).toBe(201);
});

test.describe("Phase 9 — Customer CRM & Geotagging", () => {
  test("converts web inquiry in 1 click, registers manual geotagged customer, and shows external navigation link", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    // 1. Open Web Inquiries queue & 1-click convert Bianca Lim
    await page.getByRole("link", { name: /Web Inquiries/i }).first().click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin/inquiries$`));
    await expect(page.getByRole("heading", { name: "Bianca Lim" })).toBeVisible();

    const inqCard = page.locator("article").filter({ hasText: "Bianca Lim" }).first();
    const convertBtn = inqCard.getByRole("button", { name: /Convert to Customer/i });
    if (await convertBtn.isVisible()) {
      await convertBtn.click();
      await expect(page.getByRole("status")).toContainText(/Converted Bianca Lim/i);
    }

    // 2. Navigate to Customer CRM
    await page.goto(`/sites/${tenantSlug}/admin/customers`);
    await expect(page.getByRole("heading", { name: "Bianca Lim" })).toBeVisible();

    // 3. Register a manual geotagged customer
    await page.getByRole("button", { name: /Add Customer/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel(/Full Name \/ Company/i).fill("Bonifacio High Tower");
    await dialog.getByLabel("Phone Number").fill("0917 777 8899");
    await dialog.getByLabel("City / Municipality").fill("Taguig");
    await dialog.getByLabel("Latitude").fill("14.550700");
    await dialog.getByLabel("Longitude").fill("121.050900");
    await dialog.getByRole("button", { name: /Create customer/i }).click();

    await expect(page.getByRole("status")).toContainText(/Registered Bonifacio High Tower/i);
    const custCard = page.locator("article").filter({ hasText: "Bonifacio High Tower" }).first();
    await expect(custCard).toBeVisible();
    await expect(custCard.getByRole("link", { name: /Navigate/i })).toHaveAttribute(
      "href",
      /google\.com\/maps\/dir/,
    );

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
