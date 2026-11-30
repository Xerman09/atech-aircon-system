import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "CoolAging AR Report";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `coolaging-${suffix}`;
  ownerEmail = `aging-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Ana Reyes",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Quezon City",
      barangay: "Eastwood",
      subscription_plan: "free",
      accept_terms: true,
    },
  });
  expect(regRes.status()).toBe(201);

  const loginRes = await request.post(`${API_URL}/auth/login`, {
    data: { email: ownerEmail, password: ownerPassword, business_slug: tenantSlug },
  });
  expect(loginRes.status()).toBe(200);
  const token = (await loginRes.json()).data.token as string;
  const auth = { Authorization: `Bearer ${token}` };

  const custRes = await request.post(`${API_URL}/customers`, {
    headers: auth,
    data: { full_name: "Eastwood Cyberpark Corp", phone: "0917 666 7777", city: "Quezon City" },
  });
  expect(custRes.status()).toBe(201);
  const customerId = (await custRes.json()).data.id as number;

  // Overdue 60+ days invoice (issued Aug 1, due Aug 15)
  const inv1 = await request.post(`${API_URL}/invoices`, {
    headers: auth,
    data: {
      customer_id: customerId,
      status: "issued",
      issue_date: "2026-08-01",
      due_date: "2026-08-15",
      items: [{ item_type: "service", description: "Chiller Overhaul", quantity: 1, unit_price: 25000 }],
    },
  });
  expect(inv1.status()).toBe(201);

  // Current invoice (issued Nov 28, due Dec 20)
  const inv2 = await request.post(`${API_URL}/invoices`, {
    headers: auth,
    data: {
      customer_id: customerId,
      status: "issued",
      issue_date: "2026-11-28",
      due_date: "2026-12-20",
      items: [{ item_type: "service", description: "Quarterly PMS", quantity: 1, unit_price: 8000 }],
    },
  });
  expect(inv2.status()).toBe(201);
});

test.describe("Phase 16 — Financial Report (AR Aging)", () => {
  test("displays Current and 60+ days overdue brackets and filters to 60+ days", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    await page.goto(`/sites/${tenantSlug}/admin/reports/ar-aging?as_of=2026-11-30`);
    await expect(
      page.getByRole("heading", { name: /Accounts Receivable \(AR\) Aging Report/i }),
    ).toBeVisible();

    await expect(page.getByText(/₱33,000\.00/).first()).toBeVisible();
    await expect(page.getByText(/₱25,000\.00/).first()).toBeVisible();
    await expect(page.getByText(/₱8,000\.00/).first()).toBeVisible();

    await page.getByRole("button", { name: /60\+ Days/i }).click();
    await expect(page).toHaveURL(/bracket=60_plus/);
    await expect(page.getByText("Eastwood Cyberpark Corp").first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});
