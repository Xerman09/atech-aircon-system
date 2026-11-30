import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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

const SAMPLE_EXPENSE: TenantExpense = {
  id: 5,
  business_id: 2,
  expense_date: "2026-11-30",
  category: "cogs_parts",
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
  it("renders category totals, expense row, and records a new expense", async () => {
    const user = userEvent.setup();
    createExpenseActionMock.mockResolvedValue({
      ok: true,
      expense: { ...SAMPLE_EXPENSE, id: 6, description: "Service Van Fuel", amount: 1800 },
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
    expect(screen.getAllByText(/₱8,400\.00/).length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("button", { name: /Record Expense/i }));
    await user.type(screen.getByLabelText(/Description/i), "Service Van Fuel");
    await user.type(screen.getByLabelText(/Amount \(PHP\)/i), "1800");

    await user.click(screen.getByRole("button", { name: /Save Expense/i }));
    expect(createExpenseActionMock).toHaveBeenCalledTimes(1);
  });
});
