import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetPhAddressCache } from "@/lib/ph-address";
import { PhAddressFields } from "./PhAddressFields";

function AddressHarness({ showPostalCode = true }: { showPostalCode?: boolean }) {
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [barangay, setBarangay] = useState("");
  const [postalCode, setPostalCode] = useState("");
  return (
    <PhAddressFields
      province={province}
      city={city}
      barangay={barangay}
      postalCode={postalCode}
      showPostalCode={showPostalCode}
      onChange={(next) => {
        setProvince(next.province);
        setCity(next.city);
        setBarangay(next.barangay);
        if (typeof next.postalCode === "string") setPostalCode(next.postalCode);
      }}
    />
  );
}

describe("PhAddressFields", () => {
  beforeEach(() => {
    resetPhAddressCache();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.endsWith("/ph-address/index.json")) {
          return new Response(
            JSON.stringify({
              provinces: [
                {
                  name: "Metro Manila",
                  slug: "metro-manila",
                  cities: [{ code: "137403000", name: "City of Pasig", zip: "1600" }],
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        if (url.endsWith("/ph-address/barangays/metro-manila.json")) {
          return new Response(
            JSON.stringify({
              barangays: { "137403000": ["Kapitolyo", "San Antonio"] },
              zips: { "137403000": { Kapitolyo: "1603" } },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response("Not found", { status: 404 });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("cascades Province -> City -> Barangay searchable dropdowns and auto-fills postal code", async () => {
    const user = userEvent.setup();
    render(<AddressHarness showPostalCode={true} />);

    // Wait for provinces to load and choose Metro Manila
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Province \/ Metro Manila/i })).toHaveTextContent("Select province"),
    );
    await user.click(screen.getByRole("button", { name: /Province \/ Metro Manila/i }));
    await user.click(screen.getByRole("option", { name: "Metro Manila" }));

    // Choose City of Pasig -> auto-fills 1600
    await user.click(screen.getByRole("button", { name: /City \/ Municipality/i }));
    await user.click(screen.getByRole("option", { name: "City of Pasig" }));
    expect(screen.getByLabelText("Postal Code")).toHaveValue("1600");

    // Choose Kapitolyo -> overrides with barangay-specific 1603
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Barangay/i })).toHaveTextContent("Select barangay"),
    );
    await user.click(screen.getByRole("button", { name: /Barangay/i }));
    await user.click(screen.getByRole("option", { name: "Kapitolyo" }));
    expect(screen.getByLabelText("Postal Code")).toHaveValue("1603");
  });
});
