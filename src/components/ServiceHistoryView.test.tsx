import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ServiceHistoryView } from "./ServiceHistoryView";
import type { ServiceLog } from "@/lib/services";

const replaceMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

const SAMPLE_LOG: ServiceLog = {
  id: 31,
  business_id: 2,
  customer_id: 14,
  customer_unit_id: 25,
  invoice_id: null,
  service_date: "2026-11-30",
  scheduled_time: null,
  status: "completed",
  service_type: "pms",
  technician_user_id: null,
  technician_name: "Rico Santos",
  parts_used: "Capacitor 35uF",
  freon_type: "R32",
  freon_used_kg: 0.4,
  remarks: "Cleaned evaporator coil and drain pan.",
  next_pms_due_date: "2026-12-10",
  pms_due_state: "due_soon",
  completed_at: "2026-11-30T11:00:00+08:00",
  created_at: "2026-11-30T11:00:00+08:00",
  customer_name: "BGC Corporate Center",
  customer_code: "CUST-0014",
  customer_phone: "0917 555 9999",
  unit_brand: "Daikin",
  unit_model: "VRV-400",
  unit_type: "cassette",
  unit_room_location: "Conference Room A",
  unit_serial_number: "SN-DK-400",
};

describe("ServiceHistoryView", () => {
  it("renders service log details, PMS Due Soon badge, and activates Automated PMS Due filter", async () => {
    const user = userEvent.setup();

    render(
      <ServiceHistoryView
        basePath="/sites/cool-air/admin/services"
        customersUrl="/sites/cool-air/admin/customers"
        logs={[SAMPLE_LOG]}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        error={null}
        filters={{}}
        timeZone="Asia/Manila"
      />,
    );

    expect(screen.getByText("BGC Corporate Center")).toBeInTheDocument();
    expect(screen.getByText("Rico Santos")).toBeInTheDocument();
    expect(screen.getByText(/Capacitor 35uF/i)).toBeInTheDocument();
    expect(screen.getByText(/R32 \(0\.4 kg\)/i)).toBeInTheDocument();
    expect(screen.getByText(/PMS Due Soon/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /PMS Due \/ Overdue \(30 Days\)/i }));
    expect(replaceMock).toHaveBeenCalledWith(
      "/sites/cool-air/admin/services?pms_due=due_30d",
      { scroll: false },
    );
  });
});
