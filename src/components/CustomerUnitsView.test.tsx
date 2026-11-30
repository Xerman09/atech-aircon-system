import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CustomerUnitsView } from "./CustomerUnitsView";
import type { CustomerUnit } from "@/lib/units";

const replaceMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

const saveUnitMock = vi.fn();
const deleteUnitMock = vi.fn();
vi.mock("@/lib/unit-actions", () => ({
  saveCustomerUnitAction: (...args: unknown[]) => saveUnitMock(...args),
  deleteCustomerUnitAction: (...args: unknown[]) => deleteUnitMock(...args),
}));

const SAMPLE_UNIT: CustomerUnit = {
  id: 21,
  business_id: 3,
  customer_id: 11,
  brand: "Panasonic",
  model: "CS-XU12XKQ",
  unit_type: "split",
  horsepower: 1.5,
  is_inverter: true,
  serial_number: "SN-PANA-7788",
  room_location: "Master Bedroom",
  install_date: "2025-06-15",
  warranty_until: "2028-06-15",
  status: "active",
  notes: "Mounted on east wall",
  created_at: "2026-11-30T10:00:00+08:00",
  service_count: 2,
  last_service_date: "2026-09-10",
  next_pms_date: "2026-12-10",
};

describe("CustomerUnitsView", () => {
  it("renders registered units with inverter badge and registers a new AC unit", async () => {
    const user = userEvent.setup();
    saveUnitMock.mockResolvedValue({
      ok: true,
      unit: {
        ...SAMPLE_UNIT,
        id: 22,
        brand: "Daikin",
        model: "FTKC25",
        room_location: "Study Room",
      },
      error: null,
      fieldErrors: {},
    });

    render(
      <CustomerUnitsView
        slug="cool-air"
        customerId={11}
        basePath="/sites/cool-air/admin/customers/11"
        units={[SAMPLE_UNIT]}
        error={null}
        filters={{}}
        timeZone="Asia/Manila"
        canDelete
      />,
    );

    expect(screen.getByText(/Panasonic CS-XU12XKQ/i)).toBeInTheDocument();
    expect(screen.getByText("Master Bedroom")).toBeInTheDocument();
    expect(screen.getByText("SN-PANA-7788")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Register AC Unit/i }));
    expect(screen.getByRole("dialog")).toHaveTextContent(/Register New AC Unit/i);

    await user.type(screen.getByLabelText(/Brand/i), "Daikin");
    await user.type(screen.getByLabelText(/Model Number/i), "FTKC25");
    await user.type(screen.getByLabelText(/Serial Number/i), "SN-DK-1122");
    await user.type(screen.getByLabelText(/Room \/ Location/i), "Study Room");

    await user.click(screen.getByRole("button", { name: /Register unit/i }));
    expect(saveUnitMock).toHaveBeenCalledWith(
      "cool-air",
      expect.objectContaining({
        customerId: 11,
        brand: "Daikin",
        model: "FTKC25",
        serial_number: "SN-DK-1122",
        room_location: "Study Room",
        is_inverter: true,
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/Registered Daikin FTKC25/i);
  });
});
