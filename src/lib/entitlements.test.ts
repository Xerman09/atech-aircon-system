import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({ fetchCurrentBusiness: vi.fn() }));

const { fetchCurrentBusiness } = await import("@/lib/api");
const { fetchTenantModules, isModuleEnabled, MODULE_LABELS } = await import("./entitlements");
const { ModuleLockedNotice } = await import("@/components/ModuleLockedNotice");

afterEach(() => vi.mocked(fetchCurrentBusiness).mockReset());

describe("isModuleEnabled", () => {
  it("hides only modules the plan explicitly switches off", () => {
    const free = { invoicing: false, customer_crm: true };
    expect(isModuleEnabled(free, "invoicing")).toBe(false);
    expect(isModuleEnabled(free, "customer_crm")).toBe(true);
  });

  it("treats unknown modules and a missing map as enabled (the API stays the authority)", () => {
    expect(isModuleEnabled({ invoicing: false }, "expense_tracker")).toBe(true);
    expect(isModuleEnabled(null, "invoicing")).toBe(true);
    expect(isModuleEnabled(undefined, "financial_reports")).toBe(true);
  });
});

describe("fetchTenantModules", () => {
  it("returns the plan modules from GET /v1/business", async () => {
    vi.mocked(fetchCurrentBusiness).mockResolvedValue({
      business: { modules: { invoicing: false, customer_crm: true } } as never,
      error: null,
    });
    await expect(fetchTenantModules("tok")).resolves.toEqual({ invoicing: false, customer_crm: true });
    expect(fetchCurrentBusiness).toHaveBeenCalledWith("tok");
  });

  it("returns null when the business cannot be loaded or the API predates entitlements", async () => {
    vi.mocked(fetchCurrentBusiness).mockResolvedValue({ business: null, error: "down" });
    await expect(fetchTenantModules("tok")).resolves.toBeNull();
    vi.mocked(fetchCurrentBusiness).mockResolvedValue({ business: {} as never, error: null });
    await expect(fetchTenantModules("tok")).resolves.toBeNull();
  });
});

describe("ModuleLockedNotice", () => {
  it("names the locked module and links back to admin home", () => {
    render(createElement(ModuleLockedNotice, { moduleLabel: MODULE_LABELS.invoicing, adminUrl: "/sites/free-shop/admin" }));
    expect(screen.getByRole("heading", { name: "Sales & Invoicing is not in your plan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to admin home/i })).toHaveAttribute("href", "/sites/free-shop/admin");
  });
});
