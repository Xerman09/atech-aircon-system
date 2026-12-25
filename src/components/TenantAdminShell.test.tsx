import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildTenantNav } from "@/lib/tenant-nav";
import { isNavActive, TenantAdminShell } from "./TenantAdminShell";

let pathname = "/sites/cool-breeze/admin";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));

vi.mock("@/lib/auth-actions", () => ({
  logoutAction: vi.fn(),
}));

function renderShell(opts: { isAdmin?: boolean; modules?: Record<string, boolean> | null; mode?: "path" | "subdomain" } = {}) {
  const mode = opts.mode ?? "path";
  return render(
    <TenantAdminShell
      businessName="Cool Breeze Aircon"
      userName="Maria Santos"
      userEmail="maria@coolbreeze.test"
      roleLabel={opts.isAdmin === false ? "Staff" : "Business admin"}
      groups={buildTenantNav("cool-breeze", mode, opts.modules ?? null, opts.isAdmin ?? true)}
      storefrontUrl={mode === "path" ? "/sites/cool-breeze" : "/"}
      loginUrl={mode === "path" ? "/sites/cool-breeze/admin/login" : "/admin/login"}
    >
      <div>Page body</div>
    </TenantAdminShell>,
  );
}

describe("TenantAdminShell", () => {
  beforeEach(() => {
    pathname = "/sites/cool-breeze/admin";
  });

  it("lists every section of the shop admin and marks the dashboard as the current page", () => {
    renderShell();
    const nav = screen.getByRole("navigation", { name: "Shop admin" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual([
      "Dashboard",
      "Web inquiries",
      "Customers & AC units",
      "Service history & PMS",
      "Quotations",
      "Invoices",
      "Payments",
      "Expenses",
      "Bank accounts",
      "Chart of accounts",
      "Unpaid balances",
      "Sales & net income",
      "Storefront settings",
      "Manual guide",
      "View booking page",
    ]);
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Invoices" })).toHaveAttribute("href", "/sites/cool-breeze/admin/invoices");
    expect(within(nav).getByRole("link", { name: /View booking page/ })).toHaveAttribute("target", "_blank");
    expect(screen.getByText("Page body")).toBeInTheDocument();
    expect(screen.getByText("maria@coolbreeze.test")).toBeInTheDocument();
  });

  it("highlights the section for sub-pages and shows its name in the top bar", () => {
    pathname = "/sites/cool-breeze/admin/customers/42";
    renderShell();
    const nav = screen.getByRole("navigation", { name: "Shop admin" });
    expect(within(nav).getByRole("link", { name: "Customers & AC units" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("banner")).toHaveTextContent("Customers & AC units");
  });

  it("works with subdomain addresses", () => {
    pathname = "/admin/reports/ar-aging";
    renderShell({ mode: "subdomain" });
    const nav = screen.getByRole("navigation", { name: "Shop admin" });
    expect(within(nav).getByRole("link", { name: "Unpaid balances" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Payments" })).toHaveAttribute("href", "/admin/payments");
  });

  it("marks sections outside the plan and hides settings from staff", () => {
    renderShell({ isAdmin: false, modules: { expense_tracker: false, financial_reports: false } });
    const nav = screen.getByRole("navigation", { name: "Shop admin" });
    expect(within(nav).getByRole("link", { name: "Expenses (not in your plan)" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Sales & net income (not in your plan)" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Invoices" })).toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: /Storefront settings/ })).not.toBeInTheDocument();
    expect(screen.getAllByText("Staff").length).toBeGreaterThanOrEqual(1);
  });

  it("opens the top-bar profile dropdown with shop actions, theme toggle, and sign out", async () => {
    const user = userEvent.setup();
    renderShell();
    const banner = screen.getByRole("banner");
    await user.click(within(banner).getByRole("button", { name: "Profile menu for Maria Santos" }));
    const menu = screen.getByRole("menu", { name: "Profile options" });
    expect(within(menu).getByRole("menuitem", { name: "Dashboard" })).toHaveAttribute("href", "/sites/cool-breeze/admin");
    expect(within(menu).getByRole("menuitem", { name: "Storefront settings" })).toHaveAttribute("href", "/sites/cool-breeze/admin/settings");
    expect(within(menu).getByRole("menuitem", { name: "View booking page" })).toHaveAttribute("href", "/sites/cool-breeze");
    expect(within(menu).getByRole("menuitem", { name: /Switch to dark theme/i })).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Sign out" })).toBeInTheDocument();
  });

  it("opens the menu on small screens and closes it with Escape or after choosing a page", async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const drawer = screen.getByRole("dialog", { name: "Shop admin menu" });
    expect(within(drawer).getByRole("navigation", { name: "Shop admin menu" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Payments" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("hides and restores the desktop sidebar from the top bar toggle button", async () => {
    const user = userEvent.setup();
    renderShell();
    expect(screen.getByRole("navigation", { name: "Shop admin" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hide sidebar" }));
    expect(screen.queryByRole("navigation", { name: "Shop admin" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show sidebar" }));
    expect(screen.getByRole("navigation", { name: "Shop admin" })).toBeInTheDocument();
  });
});

describe("isNavActive", () => {
  it("matches a section and its sub-pages but not look-alike paths", () => {
    expect(isNavActive("/sites/a/admin", "/admin")).toBe(true);
    expect(isNavActive("/admin/", "/admin")).toBe(true);
    expect(isNavActive("/sites/a/admin/invoices", "/admin")).toBe(false);
    expect(isNavActive("/sites/a/admin/customers/9", "/admin/customers")).toBe(true);
    expect(isNavActive("/sites/a/admin/customers-archive", "/admin/customers")).toBe(false);
  });
});
