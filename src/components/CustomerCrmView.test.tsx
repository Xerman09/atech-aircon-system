import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CustomerCrmView } from "./CustomerCrmView";
import type { TenantCustomer } from "@/lib/crm";

const replaceMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

// Stub dynamic map in unit test environment
vi.mock("next/dynamic", () => ({
  default: () =>
    function StubMap({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
      return (
        <button type="button" onClick={() => onSelect(14.5547, 121.0244)}>
          Mock OpenStreetMap Click
        </button>
      );
    },
}));

const saveCustomerMock = vi.fn();
vi.mock("@/lib/crm-actions", () => ({
  saveCustomerAction: (...args: unknown[]) => saveCustomerMock(...args),
}));

const loadCustomerUnitsMock = vi.fn().mockResolvedValue({
  ok: true,
  units: [
    {
      id: 41,
      business_id: 2,
      customer_id: 8,
      brand: "Daikin",
      model: "FTKC35TVM",
      unit_type: "split",
      horsepower: 1.5,
      is_inverter: true,
      serial_number: "SN-9910",
      room_location: "Master Bedroom",
      install_date: "2025-05-10",
      warranty_until: null,
      status: "active",
      notes: null,
      created_at: null,
      service_count: 2,
      last_service_date: "2026-09-01",
      next_pms_date: "2027-01-01",
    },
  ],
  error: null,
});

vi.mock("@/lib/unit-actions", () => ({
  loadCustomerUnitsAction: (...args: unknown[]) => loadCustomerUnitsMock(...args),
  saveCustomerUnitAction: vi.fn().mockResolvedValue({ ok: true, unit: null, error: null, fieldErrors: {} }),
}));

const loadCustomerServiceLogsMock = vi.fn().mockResolvedValue({
  ok: true,
  logs: [
    {
      id: 77,
      business_id: 2,
      customer_id: 8,
      customer_unit_id: 41,
      invoice_id: null,
      service_date: "2026-09-01",
      scheduled_time: null,
      status: "completed",
      service_type: "cleaning",
      technician_user_id: null,
      technician_name: "Kuya Jun",
      parts_used: "Drain hose clamp",
      freon_type: "R32",
      freon_used_kg: 0.4,
      remarks: "Indoor coil flushed and blower cleaned.",
      next_pms_due_date: "2027-01-01",
      pms_due_state: "upcoming",
      completed_at: "2026-09-01T14:00:00+08:00",
      created_at: "2026-09-01T10:00:00+08:00",
      customer_name: "Ayala Condo Assoc",
      customer_code: "CUST-0008",
      customer_phone: "0917 888 7766",
      unit_brand: "Daikin",
      unit_model: "FTKC35TVM",
      unit_type: "split",
      unit_room_location: "Master Bedroom",
      unit_serial_number: "SN-9910",
    },
  ],
  error: null,
});

const createServiceLogMock = vi.fn().mockResolvedValue({
  ok: true,
  log: {
    id: 78,
    business_id: 2,
    customer_id: 8,
    customer_unit_id: 41,
    service_type: "cleaning",
  },
  error: null,
  fieldErrors: {},
});

vi.mock("@/lib/service-actions", () => ({
  loadCustomerServiceLogsAction: (...args: unknown[]) => loadCustomerServiceLogsMock(...args),
  createUnitServiceLogAction: (...args: unknown[]) => createServiceLogMock(...args),
}));

const loadCustomerQuotationsMock = vi.fn().mockResolvedValue({
  ok: true,
  quotations: [],
  error: null,
});
const saveQuotationMock = vi.fn().mockResolvedValue({
  ok: true,
  quotation: {
    id: 9,
    business_id: 2,
    customer_id: 8,
    quote_number: "QTN-2026-0009",
    quote_date: "2026-12-14",
    valid_until: "2026-12-29",
    status: "draft",
    client_name: "Ayala Condo Assoc",
    client_address: "100 Ayala Ave, Bel-Air, Makati, Metro Manila",
    subject: "QUOTATION FOR OFFICE AIRCONDITIONING MAINTENANCE",
    intro_text: "Intro",
    rate_section_title: "CLEANING RATE",
    items: [{ description: "Wall Mounted Split Type", quantity: 1, unit_price: 800, amount: 800 }],
    service_rates: [],
    inclusions: [],
    terms: [],
    signatory_name: null,
    signatory_title: "Head Aircon Technician",
    currency: "PHP",
    subtotal: 800,
    total_amount: 800,
    converted_invoice_id: null,
    converted_invoice_number: null,
    created_at: null,
    updated_at: null,
  },
  error: null,
  fieldErrors: {},
});

vi.mock("@/lib/quotation-actions", () => ({
  loadCustomerQuotationsAction: (...args: unknown[]) => loadCustomerQuotationsMock(...args),
  saveQuotationAction: (...args: unknown[]) => saveQuotationMock(...args),
  convertQuotationToInvoiceAction: vi.fn().mockResolvedValue({ ok: true, invoiceId: 1, error: null }),
}));

const SAMPLE_CUSTOMER: TenantCustomer = {
  id: 8,
  business_id: 2,
  customer_code: "CUST-0008",
  full_name: "Ayala Condo Assoc",
  phone: "0917 888 7766",
  email: "admin@ayalacondo.ph",
  address_line: "100 Ayala Ave",
  barangay: "Bel-Air",
  city: "Makati",
  province: "Metro Manila",
  latitude: 14.554729,
  longitude: 121.024445,
  notes: "Call lobby guard",
  source_inquiry_id: null,
  consent_at: null,
  created_at: "2026-11-30T10:00:00+08:00",
  unit_count: 3,
};

describe("CustomerCrmView", () => {
  it("renders geotagged customer with external Navigate link and opens registration modal", async () => {
    const user = userEvent.setup();
    saveCustomerMock.mockResolvedValue({
      ok: true,
      customer: { ...SAMPLE_CUSTOMER, id: 9, customer_code: "CUST-0009", full_name: "New Geotagged Client" },
      error: null,
      fieldErrors: {},
    });

    render(
      <CustomerCrmView
        slug="cool-air"
        basePath="/sites/cool-air/admin/customers"
        customers={[SAMPLE_CUSTOMER]}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        error={null}
        filters={{}}
        timeZone="Asia/Manila"
      />,
    );

    expect(screen.getByText("Ayala Condo Assoc")).toBeInTheDocument();
    const navLink = screen.getByRole("link", { name: /Navigate/i });
    expect(navLink).toHaveAttribute(
      "href",
      expect.stringContaining("https://www.google.com/maps/dir/?api=1&destination="),
    );

    // Open Add Customer modal, use map click to populate coordinates, and save
    await user.click(screen.getByRole("button", { name: /Add Customer/i }));
    expect(screen.getByRole("dialog")).toHaveTextContent(/Register New Customer/i);

    // Switch to Company, confirm separate Company Name & Contact Person fields, then switch back to Person
    await user.click(screen.getByRole("button", { name: /^Company$/i }));
    expect(screen.getByLabelText(/Company Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Contact Person/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Person$/i }));

    await user.type(screen.getByLabelText(/Full Name/i), "New Geotagged Client");
    await user.click(screen.getByRole("button", { name: /Mock OpenStreetMap Click/i }));
    expect(screen.getByLabelText("Latitude")).toHaveValue("14.5547");
    expect(screen.getByLabelText("Longitude")).toHaveValue("121.0244");

    await user.click(screen.getByRole("button", { name: /Payment Terms/i }));
    await user.click(screen.getByRole("option", { name: "Net 30 Days" }));

    await user.click(screen.getByRole("button", { name: /Create customer/i }));
    expect(saveCustomerMock).toHaveBeenCalledWith(
      "cool-air",
      expect.objectContaining({
        customer_type: "person",
        company_name: null,
        full_name: "New Geotagged Client",
        payment_terms: "Net 30 Days",
        latitude: 14.5547,
        longitude: 121.0244,
      }),
    );

    // Open the AC Units pop-up modal for the customer and verify units + services tabs
    await user.click(screen.getByRole("button", { name: /Manage AC Units \(3\)/i }));
    expect(loadCustomerUnitsMock).toHaveBeenCalledWith("cool-air", 8);
    expect(loadCustomerServiceLogsMock).toHaveBeenCalledWith("cool-air", 8);
    expect(await screen.findByText("Daikin FTKC35TVM")).toBeInTheDocument();
    expect(screen.getByText("Master Bedroom")).toBeInTheDocument();

    // Switch to Services Done tab and verify service history is displayed + Log Service works
    await user.click(screen.getByRole("tab", { name: /Services Done \(1\)/i }));
    expect(screen.getByText("General Cleaning")).toBeInTheDocument();
    expect(screen.getByText(/Indoor coil flushed and blower cleaned\./)).toBeInTheDocument();
    expect(screen.getByText(/Tech: Kuya Jun/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Log Service/i }));
    await user.click(screen.getByRole("button", { name: /Save Service Log/i }));
    expect(createServiceLogMock).toHaveBeenCalledWith(
      "cool-air",
      expect.objectContaining({ customerId: 8, unitId: 41, service_type: "cleaning" }),
    );

    // Switch to Quotations tab and create a quotation right inside the customer modal
    await user.click(screen.getByRole("tab", { name: /Quotations \(0\)/i }));
    await user.click(screen.getByRole("button", { name: /Create Quotation/i }));
    await user.click(screen.getByRole("button", { name: /Save & Preview Quotation/i }));
    expect(saveQuotationMock).toHaveBeenCalledWith(
      "cool-air",
      expect.objectContaining({
        customer_id: 8,
        client_name: "Ayala Condo Assoc",
        subject: "QUOTATION FOR OFFICE AIRCONDITIONING MAINTENANCE",
      }),
    );
  });
});
