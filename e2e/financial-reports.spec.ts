import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "CoolProfit HVAC Financials";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `coolprofit-${suffix}`;
  ownerEmail = `fin-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Diego Tan",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Makati",
      barangay: "Legazpi Village",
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
    data: { full_name: "Legazpi Suites", phone: "0917 888 9999", city: "Makati" },
  });
  const customerId = (await custRes.json()).data.id as number;

  // Invoice: 40,000 unit sale + 10,000 servicing = 50,000 billed; 30,000 collected
  const invRes = await request.post(`${API_URL}/invoices`, {
    headers: auth,
    data: {
      customer_id: customerId,
      status: "issued",
      issue_date: "2026-11-15",
      items: [
        { item_type: "unit_sale", description: "Daikin 2HP Split", quantity: 1, unit_price: 40000 },
        { item_type: "service", description: "Installation", quantity: 1, unit_price: 10000 },
      ],
    },
  });
  const invId = (await invRes.json()).data.id as number;

  await request.post(`${API_URL}/invoices/${invId}/payments`, {
    headers: { ...auth, "Idempotency-Key": `fin-e2e-${suffix}` },
    data: { payment_date: "2026-11-20", amount: 30000, method: "bank_transfer", or_number: "OR-501" },
  });

  // Expense: 15,000 COGS
  await request.post(`${API_URL}/expenses`, {
    headers: auth,
    data: {
      expense_date: "2026-11-18",
      category: "cogs_parts",
      description: "Copper & Bracket Wholesale",
      amount: 15000,
    },
  });
});

test.describe("Phase 17 — Financial Reports (Sales, Expense & Net Income)", () => {
  test("displays Accrual P&L (₱35,000.00 Net Income) and toggles to Cash Basis (₱15,000.00 Net Income)", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    await page.goto(
      `/sites/${tenantSlug}/admin/reports/financials?date_from=2026-11-01&date_to=2026-11-30&basis=accrual`,
    );
    await expect(
      page.getByRole("heading", { name: /Sales, Expense & Net Income \(P&L\)/i }),
    ).toBeVisible();

    // Accrual: 50,000 - 15,000 = 35,000
    await expect(page.getByText(/₱50,000\.00/).first()).toBeVisible();
    await expect(page.getByText(/₱35,000\.00/).first()).toBeVisible();

    // Toggle to Cash Basis: 30,000 - 15,000 = 15,000
    await page.getByRole("button", { name: /Cash Basis \(Collected\)/i }).click();
    await expect(page).toHaveURL(/basis=cash/);
    await expect(page.getByText(/₱30,000\.00/).first()).toBeVisible();
    await expect(page.getByText(/₱15,000\.00/).first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});
