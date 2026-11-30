import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "CoolCost Expense Tracker";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `coolcost-${suffix}`;
  ownerEmail = `exp-${suffix}@example.ph`;

  const regRes = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Elena Cruz",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Mandaluyong",
      barangay: "Wack-Wack",
      subscription_plan: "free",
      accept_terms: true,
    },
  });
  expect(regRes.status(), `Failed to seed tenant: ${await regRes.text()}`).toBe(201);
});

test.describe("Phase 14 — Expense Tracker & Supplier Receipts", () => {
  test("records a categorized expense with a PNG supplier receipt and previews it", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}/admin/login`);
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));

    await page.goto(`/sites/${tenantSlug}/admin/expenses`);
    await expect(
      page.getByRole("heading", { name: /Expense Tracker & Supplier Receipts/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Record Expense/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel(/Description/i).fill("Copper Tubing & Insulation Bundle");
    await dialog.getByLabel(/Supplier \/ Vendor Name/i).fill("Metro HVAC Supply");
    await dialog.getByLabel(/Amount \(PHP\)/i).fill("4250");
    await dialog.getByLabel(/Receipt \/ SI Reference/i).fill("SI-7788");

    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );
    await dialog.locator('input[type="file"]').setInputFiles({
      name: "supplier-receipt.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });

    await dialog.getByRole("button", { name: /Save Expense/i }).click();
    await expect(page.getByRole("status")).toContainText(/Recorded expense/i);
    await expect(page.getByText("Copper Tubing & Insulation Bundle").first()).toBeVisible();
    await expect(page.getByText(/₱4,250\.00/).first()).toBeVisible();

    await page.getByRole("button", { name: /View Receipt/i }).first().click();
    const preview = page.getByRole("dialog");
    await expect(preview).toBeVisible();
    await expect(preview.locator("img")).toBeVisible();
    await preview.getByRole("button", { name: /Close receipt preview/i }).click();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});
