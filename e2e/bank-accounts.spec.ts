import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";
const password = "StrongPassword123!";

test("registers a bank account, pays an expense from it, and keeps it on the expense once deactivated", async ({
  page,
  request,
}) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const slug = `bank-${suffix}`;
  const email = `bank-${suffix}@example.ph`;
  const reg = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: "Bank Test Aircon",
      slug,
      owner_name: "Elena Cruz",
      email,
      password,
      phone: "09171234567",
      city: "Mandaluyong",
      barangay: "Wack-Wack",
      plan: "pro",
      accept_terms: true,
    },
  });
  expect(reg.status(), `Failed to seed tenant: ${await reg.text()}`).toBe(201);

  const expectNoOverflow = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  const dialog = page.getByRole("dialog");

  await page.goto(`/sites/${slug}/admin/login`);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /Sign in to workspace/i }).click();
  await expect(page).toHaveURL(new RegExp(`/sites/${slug}/admin$`));

  await page.goto(`/sites/${slug}/admin/bank-accounts`);
  await page.getByRole("button", { name: "Add bank account" }).click();
  await dialog.getByLabel(/Bank or e-wallet/).fill("BDO");
  await dialog.getByLabel(/Account name/).fill("Bank Test Aircon");
  await dialog.getByLabel(/Last 4 digits/).fill("0123");
  await expectNoOverflow();
  await dialog.getByRole("button", { name: "Save account" }).click();
  await expect(page.getByText("Added BDO ending 0123.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Bank accounts" }).getByRole("listitem")).toHaveCount(1);
  await expectNoOverflow();

  await page.goto(`/sites/${slug}/admin/expenses`);
  await page.getByRole("button", { name: /Record Expense/i }).first().click();
  await dialog.getByLabel(/Description/i).fill("Shop rent");
  await dialog.getByLabel(/Amount \(PHP\)/i).fill("5000");
  await dialog.getByRole("button", { name: /Paid from/ }).click();
  await dialog.getByRole("option", { name: "BDO ending 0123 (Bank Test Aircon)" }).click();
  await dialog.getByRole("button", { name: /Save Expense/i }).click();
  await expect(page.getByText(/Recorded expense/i)).toBeVisible();
  await expect(page.getByRole("cell", { name: /BDO ending 0123/ })).toBeVisible();

  await page.goto(`/sites/${slug}/admin/bank-accounts`);
  await page.getByRole("button", { name: "Edit BDO ending 0123" }).click();
  await dialog.getByRole("checkbox", { name: /Active/ }).uncheck();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Updated BDO ending 0123.")).toBeVisible();
  await expect(page.getByText("Inactive", { exact: true })).toBeVisible();

  await page.goto(`/sites/${slug}/admin/expenses`);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(dialog.getByRole("button", { name: /Paid from/ })).toContainText("BDO ending 0123 (no longer active)");
  await dialog.getByLabel(/Amount \(PHP\)/i).fill("5100");
  await dialog.getByRole("button", { name: /Save Changes/i }).click();
  await expect(page.getByText(/Updated expense/i)).toBeVisible();
  await expect(page.getByRole("cell", { name: /BDO ending 0123/ })).toBeVisible();
});
