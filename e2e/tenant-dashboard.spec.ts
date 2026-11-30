import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "CoolCommand HVAC Dashboard";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `coolcmd-${suffix}`;
  ownerEmail = `dash-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Marco Diaz",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Makati",
      barangay: "Salcedo Village",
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
    data: {
      full_name: "Ayala Triangle Tower",
      phone: "0917 222 3333",
      city: "Makati",
      latitude: 14.5572,
      longitude: 121.0235,
    },
  });
  expect(custRes.status()).toBe(201);
  const customerId = (await custRes.json()).data.id as number;

  const unitRes = await request.post(`${API_URL}/customers/${customerId}/units`, {
    headers: auth,
    data: { brand: "Daikin", model: "VRV-500", unit_type: "cassette", horsepower: 3.0, is_inverter: true },
  });
  expect(unitRes.status()).toBe(201);
  const unitId = (await unitRes.json()).data.id as number;

  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10);

  await request.post(`${API_URL}/units/${unitId}/service-logs`, {
    headers: auth,
    data: {
      service_date: today,
      service_type: "pms",
      status: "scheduled",
      technician_name: "Rico Santos",
      next_pms_due_date: nextWeek,
    },
  });

  await request.post(`${API_URL}/public/businesses/${tenantSlug}/inquiries`, {
    data: {
      full_name: "Urgent Condo Lead",
      phone: "0917 444 5555",
      city: "Makati",
      service_type: "cleaning",
      consent_given: true,
    },
  });
});

test.describe("Phase 15 — Tenant Admin Dashboard Command Center", () => {
  test("displays KPIs, today scheduled jobs, pending inquiries, due PMS, and OpenStreetMap pins", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    await expect(page.getByText("Today's Scheduled Jobs").first()).toBeVisible();
    await expect(page.getByText("Pending Web Inquiries").first()).toBeVisible();
    await expect(page.getByText("Due PMS Reminders").first()).toBeVisible();
    await expect(page.getByText("Urgent Condo Lead")).toBeVisible();
    await expect(page.getByText("Ayala Triangle Tower").first()).toBeVisible();
    await expect(page.getByText(/Geotagged Customer Service Map/i)).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});
