import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChartOfAccountsView } from "./ChartOfAccountsView";

const saveCoaMock = vi.fn().mockResolvedValue({
  ok: true,
  account: {
    id: 50,
    business_id: 1,
    code: "6090",
    name: "Technician Uniforms & PPE",
    account_type: "expense",
    normal_balance: "debit",
    subtype: "Field Operations",
    description: null,
    is_system: false,
    is_active: true,
    created_at: null,
    updated_at: null,
  },
  error: null,
  fieldErrors: {},
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/coa-actions", () => ({
  saveCoaAccountAction: (...args: unknown[]) => saveCoaMock(...args),
  deleteCoaAccountAction: vi.fn().mockResolvedValue({ ok: true, error: null }),
  seedDefaultCoaAction: vi.fn().mockResolvedValue({ ok: true, inserted: 0, error: null }),
}));

describe("ChartOfAccountsView", () => {
  it("renders Aircon GL accounts and creates a custom GL account via modal", async () => {
    const user = userEvent.setup();
    render(
      <ChartOfAccountsView
        slug="cool-air"
        basePath="/sites/cool-air/admin/chart-of-accounts"
        isAdmin={true}
        accounts={[
          {
            id: 1,
            business_id: 1,
            code: "4020",
            name: "Aircon Cleaning & PMS Service Revenue",
            account_type: "revenue",
            normal_balance: "credit",
            subtype: "Service Revenue",
            description: "General cleaning and chemical wash fees.",
            is_system: true,
            is_active: true,
            created_at: null,
            updated_at: null,
          },
        ]}
        summary={{ total: 33, by_type: { asset: 10, liability: 5, equity: 3, revenue: 5, cogs: 4, expense: 6 } }}
        filters={{ q: "", type: "" }}
        error={null}
      />,
    );

    expect(screen.getByText("4020")).toBeInTheDocument();
    expect(screen.getByText("Aircon Cleaning & PMS Service Revenue")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Add GL Account/i }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText(/GL Code/i), "6090");
    await user.type(within(dialog).getByLabelText(/Account Name/i), "Technician Uniforms & PPE");
    await user.click(within(dialog).getByRole("button", { name: /^Add GL account$/i }));

    expect(saveCoaMock).toHaveBeenCalledWith(
      "cool-air",
      expect.objectContaining({
        code: "6090",
        name: "Technician Uniforms & PPE",
        account_type: "expense",
        normal_balance: "debit",
      }),
    );
  });
});
