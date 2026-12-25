import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
const businessName = "Cool Inquiry Test Aircon";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `inq-${suffix}`;

  const res = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Marco Reyes",
      email: `marco-${suffix}@example.ph`,
      password: "StrongPassword123!",
      phone: "09171234567",
      city: "Mandaluyong",
      barangay: "Highway Hills",
      subscription_plan: "free",
      accept_terms: true,
    },
  });
  expect(res.status(), `Failed to seed tenant: ${await res.text()}`).toBe(201);
});

test.describe("Phase 8 — Tenant Public Inquiry Form", () => {
  test("enforces RA 10173 explicit opt-in consent and submits lead tagged to tenant", async ({
    page,
  }) => {
    await page.goto(`/sites/${tenantSlug}`);
    await expect(page.getByRole("heading", { name: /Request a Service or Quote/i })).toBeVisible();

    const consentCheckbox = page.getByRole("checkbox", { name: /Data Privacy Consent/i });
    await expect(consentCheckbox).not.toBeChecked();

    await page.getByLabel(/Full Name/i).fill("Liza Mendoza");
    await page.getByLabel(/Mobile \/ Phone Number/i).fill("0917 888 4321");
    await page.getByLabel(/Email Address/i).fill("liza@example.ph");
    await page.getByLabel(/Unit Details or Notes/i).fill("1.5HP split type needs chemical wash.");

    // The booking guide opens over the form and leaves the typed details alone
    await page.getByRole("button", { name: "How to book" }).click();
    await expect(page.getByRole("dialog", { name: "How to book an aircon service" })).toBeVisible();
    await page.getByRole("button", { name: "Close guide" }).click();
    await expect(page.getByLabel(/Full Name/i)).toHaveValue("Liza Mendoza");

    // Submitting without consent must show validation error
    await page.getByRole("button", { name: /Submit inquiry/i }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /review the highlighted fields/i }),
    ).toBeVisible();

    // Check consent and submit
    await consentCheckbox.check();
    await page.getByRole("button", { name: /Submit inquiry/i }).click();

    await expect(page.getByRole("status")).toContainText(/INQ-\d+/);
    await expect(page.getByRole("status")).toContainText(businessName);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
