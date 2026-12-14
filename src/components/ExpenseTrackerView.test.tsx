import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CoaAccount } from "@/lib/coa";
import type { TenantExpense } from "@/lib/expenses";
import { ExpenseTrackerView } from "./ExpenseTrackerView";

const pushMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

const createExpenseActionMock = vi.fn();
vi.mock("@/lib/expense-actions", () => ({
  createExpenseAction: (...args: unknown[]) => createExpenseActionMock(...args),
  updateExpenseAction: vi.fn(),
  deleteExpenseAction: vi.fn(),
  uploadExpenseReceiptAction: vi.fn(),
}));

const SAMPLE_COA: CoaAccount[] = [
  {
    id: 101,
    business_id: 2,
    code: "5020",
    name: "Refrigerant / Freon Used",
    account_type: "cogs",
    normal_balance: "debit",
    subtype: "Direct Materials",
    description: "R32, R410A, and R22 refrigerant refills.",
    is_system: true,
    is_active: true,
    created_at: null,
    updated_at: null,
  },
  {
    id: 102,
    business_id: 2,
    code: "6020",
    name: "Fuel, Tolls & Field Transport",
    account_type: "expense",
    normal_balance: "debit",
    subtype: "Field Operations",
    description: "Service vehicle fuel and expressway tolls.",
    is_system: true,
    is_active: true,
    created_at: null,
    updated_at: null,
  },
];

const SAMPLE_EXPENSE: TenantExpense = {
  id: 5,
  business_id: 2,
  expense_date: "2026-11-30",
  category: "cogs_parts",
  coa_account_id: 101,
  coa_code: "5020",
  coa_name: "Refrigerant / Freon Used",
  coa_account_type: "cogs",
  subcategory: "Refrigerant",
  description: "2 Tanks R32 Freon",
  supplier_name: "CoolParts PH",
  amount: 8400,
  currency: "PHP",
  payment_method: "bank_transfer",
  reference_number: "SI-4455",
  receipt_path: null,
  receipt_mime: null,
  receipt_size_bytes: null,
  created_at: "2026-11-30T10:00:00+08:00",
  updated_at: "2026-11-30T10:00:00+08:00",
};

describe("ExpenseTrackerView", () => {
  it("renders category totals, GL account, payment method, and records a new expense with COA and payment method", async () => {
    const user = userEvent.setup();
    createExpenseActionMock.mockResolvedValue({
      ok: true,
      expense: {
        ...SAMPLE_EXPENSE,
        id: 6,
        coa_account_id: 102,
        coa_code: "6020",
        coa_name: "Fuel, Tolls & Field Transport",
        description: "Service Van Fuel",
        amount: 1800,
        payment_method: "gcash",
      },
      error: null,
      fieldErrors: {},
    });

    render(
      <ExpenseTrackerView
        slug="cool-air"
        basePath="/sites/cool-air/admin/expenses"
        timezone="Asia/Manila"
        currency="PHP"
        canDelete={true}
        expenses={[SAMPLE_EXPENSE]}
        coaAccounts={SAMPLE_COA}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        summary={{
          total_expenses: 8400,
          expense_count: 1,
          cogs_parts_total: 8400,
          fuel_field_ops_total: 0,
          overhead_total: 0,
        }}
        filters={{}}
        error={null}
      />,
    );

    expect(screen.getByText("2 Tanks R32 Freon")).toBeInTheDocument();
    expect(screen.getByText(/5020 · Refrigerant \/ Freon Used/)).toBeInTheDocument();
    expect(screen.getByText("Bank Transfer")).toBeInTheDocument();
    expect(screen.getAllByText(/₱8,400\.00/).length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("button", { name: /Record Expense/i }));
    const dialog = screen.getByRole("dialog");

    // Select Chart of Accounts GL entry
    await user.click(within(dialog).getByRole("button", { name: /Chart of Accounts/i }));
    await user.click(screen.getByRole("option", { name: /6020 — Fuel, Tolls & Field Transport/i }));

    // Select Payment Method Used
    await user.click(within(dialog).getByRole("button", { name: /Payment Method Used/i }));
    await user.click(screen.getByRole("option", { name: "GCash" }));

    await user.type(within(dialog).getByLabelText(/Description/i), "Service Van Fuel");
    await user.type(within(dialog).getByLabelText(/Amount \(PHP\)/i), "1800");

    await user.click(within(dialog).getByRole("button", { name: /Save Expense/i }));
    expect(createExpenseActionMock).toHaveBeenCalledWith(
      "cool-air",
      expect.objectContaining({
        coa_account_id: 102,
        payment_method: "gcash",
        description: "Service Van Fuel",
        amount: 1800,
      }),
    );
  });
});
