import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TenantCustomer } from "@/lib/crm";
import type { TenantInvoice } from "@/lib/invoices";
import { SalesInvoicingView } from "./SalesInvoicingView";

const pushMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

const createInvoiceActionMock = vi.fn();
vi.mock("@/lib/invoice-actions", () => ({
  createInvoiceAction: (...args: unknown[]) => createInvoiceActionMock(...args),
  fetchInvoiceDetailAction: vi.fn(),
  updateInvoiceStatusAction: vi.fn(),
}));

const SAMPLE_CUSTOMERS: TenantCustomer[] = [
  {
    id: 1,
    business_id: 2,
    customer_code: "CUST-0001",
    full_name: "Vertex Tower Admin",
    phone: "0917 111 2222",
    email: "admin@vertextower.ph",
    address_line: "123 Ayala Ave",
    city: "Makati",
    barangay: "Bel-Air",
    province: "Metro Manila",
    latitude: null,
    longitude: null,
    notes: null,
    source_inquiry_id: null,
    consent_at: "2026-11-30T10:00:00+08:00",
    unit_count: 2,
    created_at: "2026-11-30T10:00:00+08:00",
  },
];

const SAMPLE_INVOICE: TenantInvoice = {
  id: 10,
  business_id: 2,
  customer_id: 1,
  invoice_number: "INV-0001",
  document_type: "invoice",
  status: "issued",
  issue_date: "2026-11-30",
  due_date: "2026-12-15",
  currency: "PHP",
  subtotal: 41000,
  discount_total: 1000,
  tax_total: 0,
  total_amount: 40000,
  amount_paid: 0,
  balance_due: 40000,
  notes: "Net 15 Days",
  issued_at: "2026-11-30T11:00:00+08:00",
  voided_at: null,
  created_at: "2026-11-30T11:00:00+08:00",
  customer_name: "Vertex Tower Admin",
  customer_code: "CUST-0001",
  customer_phone: "0917 111 2222",
  item_count: 3,
};

describe("SalesInvoicingView", () => {
  it("renders formatted AR summary cards, invoice row, and calculates multi-line total in create modal", async () => {
    const user = userEvent.setup();
    createInvoiceActionMock.mockResolvedValue({
      ok: true,
      invoice: {
        ...SAMPLE_INVOICE,
        id: 11,
        invoice_number: "INV-0002",
        total_amount: 3500,
        balance_due: 3500,
      },
      error: null,
      fieldErrors: {},
    });

    render(
      <SalesInvoicingView
        slug="cool-air"
        basePath="/sites/cool-air/admin/invoices"
        timezone="Asia/Manila"
        currency="PHP"
        canVoid={true}
        invoices={[SAMPLE_INVOICE]}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        summary={{
          total_billed: 40000,
          total_collected: 0,
          total_ar_balance: 40000,
        }}
        customers={SAMPLE_CUSTOMERS}
        filters={{}}
        error={null}
      />,
    );

    expect(screen.getByText("INV-0001")).toBeInTheDocument();
    expect(screen.getByText("Vertex Tower Admin")).toBeInTheDocument();
    expect(screen.getAllByText(/₱40,000\.00/).length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("button", { name: /Create Job Order \/ Invoice/i }));

    const descInput = screen.getByLabelText(/Description/i);
    const priceInput = screen.getByLabelText(/Unit Price/i);

    await user.type(descInput, "General Chemical Cleaning");
    await user.type(priceInput, "3500");

    expect(screen.getAllByText(/₱3,500\.00/).length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("button", { name: /Save Invoice/i }));
    expect(createInvoiceActionMock).toHaveBeenCalledTimes(1);
  });
});
