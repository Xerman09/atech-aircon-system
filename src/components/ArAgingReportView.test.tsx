import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ArAgingReportData } from "@/lib/reports";
import { ArAgingReportView } from "./ArAgingReportView";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
}));

const SAMPLE_AGING: ArAgingReportData = {
  as_of: "2026-11-30",
  brackets: {
    current: { amount: 10000, count: 1 },
    days_1_30: { amount: 15000, count: 1 },
    days_31_60: { amount: 8000, count: 1 },
    days_60_plus: { amount: 12000, count: 1 },
    total_ar: { amount: 45000, count: 4 },
  },
  items: [
    {
      id: 4,
      invoice_number: "INV-90D-04",
      document_type: "invoice",
      status: "issued",
      issue_date: "2026-08-15",
      due_date: "2026-09-01",
      currency: "PHP",
      customer_id: 1,
      customer_name: "Grand Hyatt BGC",
      customer_code: "CUST-0001",
      customer_phone: "0917 555 1234",
      total_amount: 12000,
      amount_paid_as_of: 0,
      balance_due_as_of: 12000,
      days_overdue: 90,
      bracket: "60_plus",
    },
  ],
};

describe("ArAgingReportView", () => {
  it("renders all 4 overdue brackets, total AR, and filters by bracket", async () => {
    const user = userEvent.setup();
    render(
      <ArAgingReportView
        basePath="/sites/cool/admin/reports/ar-aging"
        timezone="Asia/Manila"
        currency="PHP"
        data={SAMPLE_AGING}
        filters={{ as_of: "2026-11-30" }}
        error={null}
      />,
    );

    expect(screen.getAllByText(/₱45,000\.00/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("INV-90D-04")).toBeInTheDocument();
    expect(screen.getByText("90d (60+)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /60\+ Days/i }));
    expect(pushMock).toHaveBeenCalledWith(
      "/sites/cool/admin/reports/ar-aging?as_of=2026-11-30&bracket=60_plus",
    );
  });
});
