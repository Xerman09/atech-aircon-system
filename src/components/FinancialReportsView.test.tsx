import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { FinancialReportData } from "@/lib/reports";
import { FinancialReportsView } from "./FinancialReportsView";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
}));

const SAMPLE_FINANCIALS: FinancialReportData = {
  date_from: "2026-11-01",
  date_to: "2026-11-30",
  basis: "accrual",
  comparison: {
    accrual_billed_total: 50000,
    cash_collected_total: 25000,
  },
  sales: {
    gross_sales: 50000,
    record_count: 1,
    unit_sales: 40000,
    servicing: 10000,
    parts: 0,
    other: 0,
  },
  expenses: {
    total_expenses: 20000,
    expense_count: 3,
    by_category: {
      cogs_parts: { amount: 12000, count: 1 },
      fuel_field_ops: { amount: 3000, count: 1 },
      overhead: { amount: 5000, count: 1 },
    },
  },
  pnl: {
    gross_sales: 50000,
    total_expenses: 20000,
    net_income: 30000,
    profit_margin_pct: 60,
  },
};

describe("FinancialReportsView", () => {
  it("renders Sales, Expenses, and Net Income P&L and switches between Accrual and Cash Basis", async () => {
    const user = userEvent.setup();
    render(
      <FinancialReportsView
        basePath="/sites/cool/admin/reports/financials"
        timezone="Asia/Manila"
        currency="PHP"
        data={SAMPLE_FINANCIALS}
        filters={{ date_from: "2026-11-01", date_to: "2026-11-30", basis: "accrual" }}
        error={null}
      />,
    );

    expect(screen.getAllByText(/₱50,000\.00/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/₱30,000\.00/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Margin: 60\.0%/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Cash Basis \(Collected\)/i }));
    expect(pushMock).toHaveBeenCalledWith(
      "/sites/cool/admin/reports/financials?date_from=2026-11-01&date_to=2026-11-30&basis=cash",
    );
  });
});
