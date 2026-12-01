import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000/v1";

let tenantSlug = "";
let ownerEmail = "";
const ownerPassword = "StrongPassword123!";
const businessName = "Cool Breeze Test Aircon";

test.beforeAll(async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  tenantSlug = `cool-breeze-${suffix}`;
  ownerEmail = `owner-${suffix}@example.ph`;

  const res = await request.post(`${API_URL}/public/register`, {
    data: {
      business_name: businessName,
      slug: tenantSlug,
      owner_name: "Maria Santos",
      email: ownerEmail,
      password: ownerPassword,
      phone: "09171234567",
      city: "Makati",
      barangay: "Poblacion",
      subscription_plan: "free",
      accept_terms: true,
    },
  });

  expect(res.status(), `Failed to seed test business: ${await res.text()}`).toBe(201);
});

test.describe("Phase 5 — Dual Path & Subdomain Routing + httpOnly Auth", () => {
  test("path routing: storefront, protected admin redirect, httpOnly login, sign out", async ({ page }) => {
    // 1. Public storefront loads with business details
    await page.goto(`/sites/${tenantSlug}`);
    await expect(page.getByRole("heading", { name: businessName })).toBeVisible();
    await expect(page.getByText(/Workspace setup in progress/i)).toBeVisible();

    // Verify no horizontal overflow at current viewport
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // 2. Unauthenticated visit to /sites/[slug]/admin redirects to login
    await page.goto(`/sites/${tenantSlug}/admin`);
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin/login$`));
    await expect(page.getByRole("heading", { name: new RegExp(`Sign in to ${businessName}`) })).toBeVisible();

    // 3. Invalid password shows alert
    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill("WrongPassword123!");
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /Invalid email, password or business/i }),
    ).toBeVisible();

    // 4. Valid login with Remember me sets persistent 30-day httpOnly cookie
    const rememberBox = page.getByRole("checkbox", { name: /Remember me for 30 days/i });
    await expect(rememberBox).not.toBeChecked();
    await rememberBox.check();
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin$`));
    await expect(page.getByRole("heading", { name: "Maria Santos" })).toBeVisible();
    await expect(page.getByText("Routing mode: path")).toBeVisible();

    // Verify token cookie is httpOnly and persistent when Remember me is checked
    const jsCookies = await page.evaluate(() => document.cookie);
    expect(jsCookies).not.toContain("atech_session");
    const allCookies = await page.context().cookies();
    const sessionCookie = allCookies.find((c) => c.name === "atech_session");
    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.expires ?? -1).toBeGreaterThan(Date.now() / 1000 + 25 * 86400);

    // 5. Sign out clears session and re-protects /admin
    await page.getByRole("button", { name: /Sign out/i }).click();
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin/login$`));
    await page.goto(`/sites/${tenantSlug}/admin`);
    await expect(page).toHaveURL(new RegExp(`/sites/${tenantSlug}/admin/login$`));
  });

  test("subdomain routing (*.localhost): storefront, admin redirect, login", async ({ page, baseURL }) => {
    const port = new URL(baseURL ?? "http://localhost:3002").port || "3002";
    const subOrigin = `http://${tenantSlug}.localhost:${port}`;

    await page.goto(`${subOrigin}/`);
    await expect(page.getByRole("heading", { name: businessName })).toBeVisible();

    await page.goto(`${subOrigin}/admin`);
    await expect(page).toHaveURL(`${subOrigin}/admin/login`);

    await page.getByLabel("Email address").fill(ownerEmail);
    await page.getByLabel("Password", { exact: true }).fill(ownerPassword);
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();

    await expect(page).toHaveURL(`${subOrigin}/admin`);
    await expect(page.getByRole("heading", { name: "Maria Santos" })).toBeVisible();
    await expect(page.getByText("Routing mode: subdomain")).toBeVisible();

    // /super-admin is blocked on tenant subdomains
    const superAdminRes = await page.goto(`${subOrigin}/super-admin`);
    expect(superAdminRes?.status()).toBe(404);
  });

  test("unknown slug renders not-found UI and /super-admin redirects to login", async ({ page }) => {
    await page.goto("/sites/nonexistent-aircon-xyz-999");
    await expect(page.getByRole("heading", { name: /Business storefront not found/i })).toBeVisible();

    await page.goto("/super-admin");
    await expect(page).toHaveURL(/\/super-admin\/login$/);
    await expect(page.getByRole("heading", { name: /ATech Super Admin Sign In/i })).toBeVisible();

    // Dark mode toggle works cleanly without overflow
    await page.getByRole("button", { name: /Switch to dark theme/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
