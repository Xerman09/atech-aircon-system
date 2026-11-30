import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "CoolCare PMS Tracker";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `coolcare-${suffix}`;
  ownerEmail = `pms-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Miguel Aquino",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Makati",
      barangay: "Bel-Air",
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
    data: { full_name: "Pinnacle Hotel", phone: "0917 888 1234", city: "Makati" },
  });
  expect(custRes.status()).toBe(201);
  const customerId = (await custRes.json()).data.id as number;

  const unitRes = await request.post(`${API_URL}/customers/${customerId}/units`, {
    headers: auth,
    data: {
      brand: "Daikin",
      model: "FXAQ32PVE",
      unit_type: "split",
      horsepower: 1.5,
      is_inverter: true,
      serial_number: "SN-PMS-101",
      room_location: "Suite 301",
    },
  });
  expect(unitRes.status()).toBe(201);
});

test.describe("Phase 11 — Service History & Automated PMS Due Filter", () => {
  test("logs service per AC unit with technician, parts/freon, and next PMS date, then filters PMS due", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    // Navigate to customer units
    await page.goto(`/sites/${tenantSlug}/admin/customers`);
    const custCard = page.locator("article").filter({ hasText: "Pinnacle Hotel" }).first();
    await expect(custCard).toBeVisible();
    await custCard.getByRole("link", { name: /Manage AC Units/i }).click();

    const unitCard = page.locator("article").filter({ hasText: "Daikin FXAQ32PVE" }).first();
    await expect(unitCard).toBeVisible();

    // Open Log Service modal
    await unitCard.getByRole("button", { name: /Log Service/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Set next PMS due date to tomorrow so it matches the 30-day PMS Due filter
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    await dialog.getByLabel("Assigned Technician").fill("Rico Santos");
    await dialog.getByLabel("Parts / Materials Used").fill("Capacitor 35uF");
    await dialog.getByLabel("Refrigerant / Freon Type").fill("R32");
    await dialog.getByLabel("Freon Used (kg)").fill("0.45");
    await dialog.getByLabel("Next PMS Due Date").fill(tomorrow);
    await dialog.getByLabel("Technician Remarks / Findings").fill("Full chemical clean completed.");
    await dialog.getByRole("button", { name: /Save Service Log/i }).click();

    await expect(page.getByRole("status")).toContainText(/Logged Preventive Maintenance/i);

    // Go to Service History & activate Automated PMS Due filter
    await page.goto(`/sites/${tenantSlug}/admin/services`);
    await expect(page.getByRole("heading", { name: /Service History & Automated PMS Due Filter/i })).toBeVisible();

    await page.getByRole("button", { name: /PMS Due \/ Overdue \(30 Days\)/i }).click();
    await expect(page).toHaveURL(/pms_due=due_30d/);

    const logCard = page.locator("article").filter({ hasText: "Pinnacle Hotel" }).first();
    await expect(logCard).toBeVisible();
    await expect(logCard.getByText("Rico Santos")).toBeVisible();
    await expect(logCard.getByText(/Capacitor 35uF/i)).toBeVisible();
    await expect(logCard.getByText(/PMS Due Soon|PMS Overdue/i)).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
