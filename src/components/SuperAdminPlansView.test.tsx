import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SuperAdminPlansView } from "./SuperAdminPlansView";
import type { PlanDefinition, PlanModuleDefinition } from "@/lib/super-admin";

const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

const updatePlanMock = vi.fn();
vi.mock("@/lib/super-admin-actions", () => ({
  updatePlanDefinitionAction: (...args: unknown[]) => updatePlanMock(...args),
}));

const MODULES: PlanModuleDefinition[] = [
  {
    key: "public_storefront",
    label: "Public Storefront & Inquiry Booking",
    category: "Storefront & Leads",
    phase: "Phase 7–8",
    description: "Booking page and directory.",
  },
  {
    key: "financial_reports",
    label: "Dashboard, AR Aging & Net Income P&L",
    category: "Reports",
    phase: "Phase 15–17",
    description: "Overdue aging and profit reports.",
  },
];

const PLANS: PlanDefinition[] = [
  {
    plan_key: "free",
    name: "Free",
    tagline: "For solo technicians",
    monthly_price_php: null,
    max_users: 1,
    allow_custom_branding: false,
    allow_subdomain: false,
    modules: { public_storefront: true, financial_reports: false },
    enabled_modules: ["public_storefront"],
    business_count: 3,
    sort_order: 1,
    updated_at: null,
  },
  {
    plan_key: "pro",
    name: "Pro",
    tagline: "For growing shops",
    monthly_price_php: 1499,
    max_users: 15,
    allow_custom_branding: true,
    allow_subdomain: true,
    modules: { public_storefront: true, financial_reports: true },
    enabled_modules: ["public_storefront", "financial_reports"],
    business_count: 2,
    sort_order: 3,
    updated_at: null,
  },
];

describe("SuperAdminPlansView", () => {
  it("renders tiers, module matrix, toggles entitlement, and updates tier settings", async () => {
    const user = userEvent.setup();
    updatePlanMock.mockResolvedValueOnce({
      ok: true,
      plan: {
        ...PLANS[0],
        modules: { public_storefront: true, financial_reports: true },
      },
      error: null,
    });

    render(<SuperAdminPlansView initialPlans={PLANS} moduleCatalog={MODULES} error={null} />);

    expect(screen.getByText("Price not set yet")).toBeInTheDocument();
    expect(screen.queryByText(/Phase \d/)).not.toBeInTheDocument();
    expect(screen.getByText(/₱1,499\.00 \/ mo/)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: /Toggle Dashboard, AR Aging & Net Income P&L on Free plan/i,
      }),
    );

    expect(updatePlanMock).toHaveBeenCalledWith({
      planKey: "free",
      modules: { public_storefront: true, financial_reports: true },
    });
    expect(await screen.findByRole("status")).toHaveTextContent(/Enabled Dashboard, AR Aging/i);

    updatePlanMock.mockResolvedValueOnce({
      ok: true,
      plan: { ...PLANS[1], max_users: 25 },
      error: null,
    });
    await user.click(screen.getByRole("button", { name: /^Edit Pro$/i }));
    const maxUsersInput = screen.getByLabelText(/Maximum users/i);
    await user.clear(maxUsersInput);
    await user.type(maxUsersInput, "25");
    await user.click(screen.getByRole("button", { name: /Save plan settings/i }));

    expect(updatePlanMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ planKey: "pro", max_users: 25 }),
    );
  });
});
