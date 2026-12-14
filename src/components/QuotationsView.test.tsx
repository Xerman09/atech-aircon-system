import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TenantQuotation } from "@/lib/quotations";
import { QuotationsView } from "./QuotationsView";

const pushMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

const saveQuotationMock = vi.fn();
vi.mock("@/lib/quotation-actions", () => ({
  saveQuotationAction: (...args: unknown[]) => saveQuotationMock(...args),
  convertQuotationToInvoiceAction: vi.fn(),
  deleteQuotationAction: vi.fn(),
  uploadQuotationAttachmentAction: vi.fn().mockResolvedValue({ ok: true, quotation: null, error: null }),
  deleteQuotationAttachmentAction: vi.fn().mockResolvedValue({ ok: true, quotation: null, error: null }),
}));

const SAMPLE_QUOTE: TenantQuotation = {
  id: 1,
  business_id: 2,
  customer_id: null,
  quote_number: "QTN-2026-0001",
  quote_date: "2026-11-06",
  valid_until: "2026-11-21",
  status: "sent",
  client_name: "ROOCH HOLDINGS INC.",
  client_address: "Gonzales St. Bonuan Boquig Dagupan City, Pangasinan",
  subject: "QUOTATION FOR OFFICE AIRCONDITIONING MAINTENANCE",
  intro_text:
    "We are pleased to submit our quotation for the preventive maintenance and cleaning of your office air-conditioning units.",
  rate_section_title: "CLEANING RATE",
  items: [
    { description: "Wall Mounted Split Type", quantity: 25, unit_price: 800, amount: 20000 },
    { description: "Window Type", quantity: 6, unit_price: 600, amount: 3600 },
    { description: "Relocation Split Wall Mounted Type", quantity: 1, unit_price: 5500, amount: 5500 },
  ],
  service_rates: [
    { description: "Split-Type Aircon Check-Up", unit_label: "Per Unit", unit_rate: 550 },
    { description: "Window-Type Aircon Check-Up", unit_label: "Per Unit", unit_rate: 450 },
  ],
  inclusions: ["Cleaning of air filters.", "Cleaning of evaporator and condenser coils."],
  terms: ["Quotation is valid for fifteen (15) days."],
  signatory_name: "LESTER M. FERNANDEZ",
  signatory_title: "Head Aircon Technician",
  currency: "PHP",
  subtotal: 29100,
  total_amount: 29100,
  converted_invoice_id: null,
  converted_invoice_number: null,
  created_at: "2026-11-06T09:00:00+08:00",
  updated_at: "2026-11-06T09:00:00+08:00",
};

describe("QuotationsView", () => {
  it("renders quotations, opens printable proposal preview, and creates a new AC maintenance quotation", async () => {
    const user = userEvent.setup();
    saveQuotationMock.mockResolvedValue({
      ok: true,
      quotation: { ...SAMPLE_QUOTE, id: 2, quote_number: "QTN-2026-0002", client_name: "BGC Office Tower" },
      error: null,
      fieldErrors: {},
    });

    render(
      <QuotationsView
        slug="cool-air"
        basePath="/sites/cool-air/admin/quotations"
        invoicesPath="/sites/cool-air/admin/invoices"
        businessName="Cool Air HVAC"
        businessAddress="Dagupan City, Pangasinan"
        businessPhone="0917 123 4567"
        businessEmail="hello@coolair.ph"
        defaultSignatoryName="LESTER M. FERNANDEZ"
        timezone="Asia/Manila"
        currency="PHP"
        canDelete={true}
        quotations={[SAMPLE_QUOTE]}
        customers={[]}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        summary={{ total_count: 1, total_quoted: 29100, approved_count: 0, open_count: 1 }}
        filters={{}}
        error={null}
      />,
    );

    expect(screen.getByText("ROOCH HOLDINGS INC.")).toBeInTheDocument();
    expect(screen.getAllByText(/₱29,100\.00/).length).toBeGreaterThanOrEqual(2);

    // Open printable preview modal and verify all sections match the quotation format
    await user.click(screen.getByRole("button", { name: /Preview \/ Print/i }));
    const previewDialog = screen.getByRole("dialog");
    expect(within(previewDialog).getByText("CLEANING RATE")).toBeInTheDocument();
    expect(within(previewDialog).getByText("SERVICE RATE")).toBeInTheDocument();
    expect(within(previewDialog).getByText("INCLUSIONS")).toBeInTheDocument();
    expect(within(previewDialog).getByText("TERMS AND CONDITIONS")).toBeInTheDocument();
    expect(within(previewDialog).getByText("LESTER M. FERNANDEZ")).toBeInTheDocument();
    await user.click(within(previewDialog).getByRole("button", { name: /Close preview/i }));

    // Create a new repair quotation using the Repair Template
    await user.click(screen.getByRole("button", { name: /New Repair Quote/i }));
    const createDialog = screen.getByRole("dialog");
    await user.type(within(createDialog).getByLabelText(/Client \/ Company Name/i), "BGC Office Tower");
    await user.click(within(createDialog).getByRole("button", { name: /Save & Preview Quotation/i }));

    expect(saveQuotationMock).toHaveBeenCalledWith(
      "cool-air",
      expect.objectContaining({
        client_name: "BGC Office Tower",
        quotation_type: "repair",
        subject: "REPAIR OF AIRCONDITIONING UNIT",
        rate_section_title: "REPAIR & REPLACEMENT",
      }),
    );
  });
});
