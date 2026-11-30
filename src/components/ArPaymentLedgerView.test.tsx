import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TenantInvoice } from "@/lib/invoices";
import type { TenantPayment } from "@/lib/payments";
import { ArPaymentLedgerView } from "./ArPaymentLedgerView";

const pushMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

const postInvoicePaymentActionMock = vi.fn();
vi.mock("@/lib/payment-actions", () => ({
  postInvoicePaymentAction: (...args: unknown[]) => postInvoicePaymentActionMock(...args),
}));

const SAMPLE_INVOICE: TenantInvoice = {
  id: 10,
  business_id: 2,
  customer_id: 1,
  invoice_number: "INV-2026-0010",
  document_type: "invoice",
  status: "partially_paid",
  issue_date: "2026-11-30",
  due_date: "2026-12-15",
  currency: "PHP",
  subtotal: 50000,
  discount_total: 0,
  tax_total: 0,
  total_amount: 50000,
  amount_paid: 20000,
  balance_due: 30000,
  notes: null,
  issued_at: "2026-11-30T10:00:00+08:00",
  voided_at: null,
  created_at: "2026-11-30T10:00:00+08:00",
  customer_name: "Rockwell Residences",
  customer_code: "CUST-0001",
  customer_phone: "0917 111 2222",
  item_count: 2,
};

const SAMPLE_PAYMENT: TenantPayment = {
  id: 41,
  business_id: 2,
  invoice_id: 10,
  customer_id: 1,
  payment_date: "2026-11-30",
  amount: 20000,
  currency: "PHP",
  method: "gcash",
  reference_number: "GCASH-99887766",
  or_number: "OR-2026-0101",
  idempotency_key: "idem-test-001",
  status: "posted",
  voided_at: null,
  void_reason: null,
  notes: "Downpayment",
  created_at: "2026-11-30T11:00:00+08:00",
  invoice_number: "INV-2026-0010",
  document_type: "invoice",
  invoice_total_amount: 50000,
  invoice_balance_due: 30000,
  invoice_status: "partially_paid",
  customer_name: "Rockwell Residences",
  customer_code: "CUST-0001",
  customer_phone: "0917 111 2222",
};

describe("ArPaymentLedgerView", () => {
  it("renders collection KPIs, posted payment row, and posts a payment via modal", async () => {
    const user = userEvent.setup();
    postInvoicePaymentActionMock.mockResolvedValue({
      ok: true,
      payment: { ...SAMPLE_PAYMENT, id: 42, amount: 30000, method: "cash", or_number: "OR-2026-0102" },
      invoice: { ...SAMPLE_INVOICE, amount_paid: 50000, balance_due: 0, status: "paid" },
      error: null,
      fieldErrors: {},
    });

    render(
      <ArPaymentLedgerView
        slug="cool-air"
        basePath="/sites/cool-air/admin/payments"
        timezone="Asia/Manila"
        currency="PHP"
        payments={[SAMPLE_PAYMENT]}
        openInvoices={[SAMPLE_INVOICE]}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        summary={{
          total_posted: 20000,
          payment_count: 1,
          cash_total: 0,
          gcash_total: 20000,
          bank_transfer_total: 0,
        }}
        filters={{}}
        error={null}
      />,
    );

    expect(screen.getByText("INV-2026-0010")).toBeInTheDocument();
    expect(screen.getByText("OR-2026-0101")).toBeInTheDocument();
    expect(screen.getAllByText(/₱20,000\.00/).length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("button", { name: /Post AR Payment/i }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    const orInput = screen.getByLabelText(/OR \/ AR Number/i);
    await user.type(orInput, "OR-2026-0102");

    await user.click(screen.getByRole("button", { name: /^Post Payment$/i }));
    expect(postInvoicePaymentActionMock).toHaveBeenCalledTimes(1);
  });
});
