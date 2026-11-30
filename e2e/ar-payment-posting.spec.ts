import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "CoolPay AR Ledger";
let invoiceNumber = "";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `coolpay-${suffix}`;
  ownerEmail = `pay-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Carlos Mendoza",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Taguig",
      barangay: "Fort Bonifacio",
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
    data: { full_name: "Uptown Place BGC", phone: "0917 777 8888", city: "Taguig" },
  });
  expect(custRes.status()).toBe(201);
  const customerId = (await custRes.json()).data.id as number;

  const invRes = await request.post(`${API_URL}/invoices`, {
    headers: auth,
    data: {
      customer_id: customerId,
      document_type: "invoice",
      status: "issued",
      issue_date: "2026-11-30",
      due_date: "2026-12-15",
      items: [
        {
          item_type: "unit_sale",
          description: "Daikin 2.0HP Split Inverter",
          quantity: 1,
          unit_price: 40000,
        },
        {
          item_type: "service",
          description: "Installation & Commissioning",
          quantity: 1,
          unit_price: 5000,
        },
      ],
    },
  });
  expect(invRes.status()).toBe(201);
  invoiceNumber = (await invRes.json()).data.invoice_number as string;
});

test.describe("Phase 13 — AR Payment Posting & Ledger", () => {
  test("posts partial GCash payment then remaining Cash payment and verifies zero AR balance", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    // Step 1: Post partial payment (₱20,000.00 via GCash) from Invoices page
    await page.goto(`/sites/${tenantSlug}/admin/invoices`);
    const row = page.locator("tr").filter({ hasText: invoiceNumber }).first();
    await expect(row).toBeVisible();
    await expect(row.getByText(/₱45,000\.00/).first()).toBeVisible();

    await row.getByRole("button", { name: /Post Payment/i }).click();
    const payDialog = page.getByRole("dialog");
    await expect(payDialog).toBeVisible();

    // Select GCash via searchable Combobox
    await payDialog.getByRole("button", { name: /Payment Method/i }).click();
    await payDialog.getByRole("option", { name: "GCash" }).click();

    await payDialog.getByLabel(/Payment Amount/i).fill("20000");
    await payDialog.getByLabel(/OR \/ AR Number/i).fill("OR-2026-9001");
    await payDialog.getByLabel(/Reference Number/i).fill("GCASH-E2E-12345");
    await payDialog.getByRole("button", { name: /^Post Payment$/i }).click();

    await expect(page.getByRole("status")).toContainText(/Remaining AR balance: ₱25,000\.00/i);
    await expect(row.getByText("Partially Paid")).toBeVisible();
    await expect(row.getByText(/₱25,000\.00/)).toBeVisible();

    // Step 2: Navigate to AR Payment Ledger and post the remaining ₱25,000.00
    await page.goto(`/sites/${tenantSlug}/admin/payments`);
    await expect(page.getByRole("heading", { name: /AR Payment Ledger & Posting/i })).toBeVisible();
    await expect(page.getByText("OR-2026-9001")).toBeVisible();
    await expect(page.getByText("GCASH-E2E-12345")).toBeVisible();

    await page.getByRole("button", { name: /Post AR Payment/i }).click();
    const ledgerDialog = page.getByRole("dialog");
    await expect(ledgerDialog).toBeVisible();
    await ledgerDialog.getByLabel(/OR \/ AR Number/i).fill("OR-2026-9002");
    await ledgerDialog.getByRole("button", { name: /^Post Payment$/i }).click();

    await expect(page.getByRole("status")).toContainText(/Remaining AR balance: ₱0\.00/i);
    await expect(page.getByText("OR-2026-9002")).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});
