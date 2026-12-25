import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StorefrontSettingsForm } from "./StorefrontSettingsForm";
import type { TenantBusiness } from "@/lib/api";

const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

const updateStorefrontMock = vi.fn();
const uploadLogoMock = vi.fn();
vi.mock("@/lib/storefront-actions", () => ({
  updateStorefrontAction: (...args: unknown[]) => updateStorefrontMock(...args),
  uploadLogoAction: (...args: unknown[]) => uploadLogoMock(...args),
}));

const INITIAL_BIZ: TenantBusiness = {
  id: 7,
  slug: "polar-air",
  name: "Polar Air Services",
  status: "active",
  phone: "0917 555 0101",
  email: "care@polar.ph",
  address_line: "12 Shaw Blvd",
  barangay: "Kapitolyo",
  city: "Pasig",
  province: "Metro Manila",
  postal_code: "1603",
  logo_path: null,
  primary_color: "#0F294A",
  accent_color: "#0284C7",
  timezone: "Asia/Manila",
  currency: "PHP",
  tagline: "Cool comfort year-round.",
  about: null,
  business_hours: "Mon-Sat 8AM-6PM",
  coverage_areas: [{ city: "Pasig", barangays: ["Kapitolyo"] }],
  service_rates: [],
  ac_catalog: [],
  subscription_plan: "pro",
  subscription_status: "active",
  subscription_expires_at: null,
  created_at: "2026-11-30T08:00:00+08:00",
};

describe("StorefrontSettingsForm", () => {
  it("adds service rate and AC unit rows and submits updated payload", async () => {
    const user = userEvent.setup();
    updateStorefrontMock.mockResolvedValue({
      ok: true,
      business: INITIAL_BIZ,
      error: null,
      fieldErrors: {},
    });

    render(
      <StorefrontSettingsForm
        slug="polar-air"
        storefrontUrl="/sites/polar-air"
        initial={INITIAL_BIZ}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Add service rate/i }));
    await user.type(screen.getByLabelText("Service Name"), "Window Type Cleaning");
    const priceInputs = screen.getAllByLabelText(/Price \(PHP\)/i);
    await user.clear(priceInputs[0]);
    await user.type(priceInputs[0], "950");

    await user.click(screen.getByRole("button", { name: /Add AC unit/i }));
    await user.type(screen.getByLabelText("Brand"), "Carrier");
    await user.type(screen.getByLabelText("Model"), "Aura 1.5HP");

    await user.click(screen.getByRole("button", { name: /Save storefront settings/i }));

    expect(updateStorefrontMock).toHaveBeenCalledTimes(1);
    const [calledSlug, payload] = updateStorefrontMock.mock.calls[0];
    expect(calledSlug).toBe("polar-air");
    expect(payload.service_rates).toHaveLength(1);
    expect(payload.service_rates[0].name).toBe("Window Type Cleaning");
    expect(payload.service_rates[0].price).toBe(950);
    expect(payload.ac_catalog).toHaveLength(1);
    expect(payload.ac_catalog[0].brand).toBe("Carrier");
    expect(await screen.findByRole("status")).toHaveTextContent(/Storefront settings saved/i);
  });

  it("leaves unset brand colors unset, so plans without them can still save", async () => {
    const user = userEvent.setup();
    updateStorefrontMock.mockReset().mockResolvedValue({ ok: true, business: INITIAL_BIZ, error: null, fieldErrors: {} });
    render(<StorefrontSettingsForm slug="polar-air" storefrontUrl="/sites/polar-air" initial={{ ...INITIAL_BIZ, primary_color: null, accent_color: null }} />);

    await user.click(screen.getByRole("button", { name: /Save storefront settings/i }));
    expect(updateStorefrontMock.mock.calls[0][1]).toMatchObject({ primary_color: null, accent_color: null });

    await user.clear(screen.getByLabelText("Accent Color"));
    await user.type(screen.getByLabelText("Accent Color"), "#FF0000");
    await user.click(screen.getByRole("button", { name: /Save storefront settings/i }));
    expect(updateStorefrontMock.mock.calls[1][1]).toMatchObject({ primary_color: null, accent_color: "#FF0000" });
  });
});
