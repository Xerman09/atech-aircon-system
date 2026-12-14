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

    await user.click(screen.getByRole("button", { name: /Create customer/i }));
    expect(saveCustomerMock).toHaveBeenCalledWith(
      "cool-air",
      expect.objectContaining({
        customer_type: "person",
        company_name: null,
        full_name: "New Geotagged Client",
        latitude: 14.5547,
        longitude: 121.0244,
      }),
    );

    // Open the AC Units pop-up modal for the customer and verify units are shown
    await user.click(screen.getByRole("button", { name: /Manage AC Units \(3\)/i }));
    expect(loadCustomerUnitsMock).toHaveBeenCalledWith("cool-air", 8);
    expect(await screen.findByText("Daikin FTKC35TVM")).toBeInTheDocument();
    expect(screen.getByText("Master Bedroom")).toBeInTheDocument();
  });
});
