import { describe, expect, it } from "vitest";
import { contrastRatio, isValidHexColor, pickReadableForeground, resolveAssetUrl } from "./color";

describe("color contrast & asset URL helpers", () => {
  it("validates 6-digit hex colors", () => {
    expect(isValidHexColor("#0F294A")).toBe(true);
    expect(isValidHexColor("#38bdf8")).toBe(true);
    expect(isValidHexColor("#fff")).toBe(false);
    expect(isValidHexColor("blue")).toBe(false);
    expect(isValidHexColor(null)).toBe(false);
  });

  it("picks WCAG-readable foregrounds for both dark and light brand colors", () => {
    expect(pickReadableForeground("#0F294A")).toBe("#FFFFFF");
    expect(pickReadableForeground("#1E40AF")).toBe("#FFFFFF");
    expect(pickReadableForeground("#38BDF8")).toBe("#090F1A");
    expect(pickReadableForeground("#FACC15")).toBe("#090F1A");

    expect(contrastRatio("#0F294A", "#FFFFFF")).toBeGreaterThan(10);
    expect(contrastRatio("#38BDF8", "#090F1A")).toBeGreaterThan(8);
  });

  it("resolves API-relative upload paths to full URLs", () => {
    expect(resolveAssetUrl("/v1/public/uploads/5/logo-abc.png")).toMatch(
      /^https?:\/\/.+\/v1\/public\/uploads\/5\/logo-abc\.png$/,
    );
    expect(resolveAssetUrl("https://cdn.example.com/logo.png")).toBe("https://cdn.example.com/logo.png");
    expect(resolveAssetUrl(null)).toBeNull();
  });
});
