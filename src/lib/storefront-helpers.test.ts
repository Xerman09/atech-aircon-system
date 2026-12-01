import { describe, expect, it } from "vitest";
import { businessInitials, inferServiceCodeFromName } from "./storefront-helpers";

describe("storefront-helpers", () => {
  it("infers booking inquiry codes from service rate titles", () => {
    expect(inferServiceCodeFromName("Split-Type Deep Clean")).toBe("cleaning");
    expect(inferServiceCodeFromName("New Unit Installation")).toBe("installation");
    expect(inferServiceCodeFromName("Freon Charging R32")).toBe("freon_charging");
    expect(inferServiceCodeFromName("Quarterly PMS Package")).toBe("pms");
    expect(inferServiceCodeFromName("System Diagnostics & Checkup")).toBe("inspection");
    expect(inferServiceCodeFromName("Compressor Repair")).toBe("repair");
    expect(inferServiceCodeFromName("Custom Copper Piping")).toBe("other");
  });

  it("extracts concise uppercase initials for shop brand fallback", () => {
    expect(businessInitials("Cool Breeze Aircon Services")).toBe("CB");
    expect(businessInitials("Frostline")).toBe("FR");
    expect(businessInitials("   ")).toBe("AC");
  });
});
