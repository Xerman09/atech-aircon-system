import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TenantDashboardData } from "@/lib/dashboard";
import { TenantDashboardView } from "./TenantDashboardView";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/components/CustomerPinsMap", () => ({
  CustomerPinsMap: ({ pins }: { pins: { full_name: string }[] }) => (
    <div data-testid="mock-pins-map">Map with {pins.length} pins</div>
  ),
}));

const SAMPLE_DATA: TenantDashboardData = {
  as_of_date: "2026-11-30",
  kpis: {
    today_jobs_count: 2,
    pending_inquiries_count: 3,
    due_pms_count: 4,
    total_customers: 18,
    total_units: 32,
    month_sales_billed: 120000,
    month_collections: 95000,
    month_expenses: 34000,
    outstanding_ar_balance: 25000,
  },
  today_jobs: [
    {
      id: 1,
      customer_id: 1,
      customer_unit_id: 1,
      service_date: "2026-11-30",
      scheduled_time: "09:00:00",
      service_type: "pms",
      status: "scheduled",
      technician_name: "Rico Santos",
      customer_name: "Salcedo Tower",
      customer_code: "CUST-0001",
      customer_phone: "0917 555 1111",
      customer_city: "Makati",
      unit_brand: "Carrier",
      unit_model: "Aura 1.5HP",
      unit_room_location: "Lobby",
    },
  ],
  pending_inquiries: [
    {
      id: 2,
      full_name: "New Web Lead",
      phone: "0917 999 0000",
      city: "Pasig",
      barangay: "Kapitolyo",
      service_type: "cleaning",
      preferred_date: "2026-12-02",
      status: "new",
      created_at: "2026-11-30T09:00:00+08:00",
    },
  ],
  due_pms: [
    {
      id: 3,
      customer_id: 1,
      customer_unit_id: 1,
      service_date: "2026-08-30",
      next_pms_due_date: "2026-12-05",
      pms_due_state: "due_soon",
      service_type: "pms",
      technician_name: "Rico Santos",
      customer_name: "Salcedo Tower",
      customer_phone: "0917 555 1111",
      unit_brand: "Carrier",
      unit_model: "Aura 1.5HP",
      unit_room_location: "Lobby",
    },
  ],
  geotagged_customers: [
    {
      id: 1,
      customer_code: "CUST-0001",
      full_name: "Salcedo Tower",
      phone: "0917 555 1111",
      city: "Makati",
      barangay: "Salcedo Village",
      latitude: 14.5597,
      longitude: 121.0226,
      unit_count: 2,
    },
  ],
};

describe("TenantDashboardView", () => {
  it("renders KPIs, operational queues, and geotagged customer map", () => {
    render(
      <TenantDashboardView
        data={SAMPLE_DATA}
        error={null}
        timezone="Asia/Manila"
        currency="PHP"
        links={{
          inquiries: "/sites/cool/admin/inquiries",
          customers: "/sites/cool/admin/customers",
          services: "/sites/cool/admin/services",
          invoices: "/sites/cool/admin/invoices",
          payments: "/sites/cool/admin/payments",
          expenses: "/sites/cool/admin/expenses",
        }}
      />,
    );

    expect(screen.getByText(/₱120,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/₱25,000\.00/)).toBeInTheDocument();
    expect(screen.getByText("New Web Lead")).toBeInTheDocument();
    expect(screen.getByTestId("mock-pins-map")).toHaveTextContent("Map with 1 pins");
  });
});
