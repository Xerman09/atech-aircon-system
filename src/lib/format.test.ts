import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatMoney, todayInTimeZone } from "./format";

describe("formatMoney", () => {
  it("formats pesos with symbol, separators and two decimals", () => {
    expect(formatMoney(1250.5)).toBe("₱1,250.50");
    expect(formatMoney("18450")).toBe("₱18,450.00");
    expect(formatMoney(0)).toBe("₱0.00");
  });

  it("supports other currencies", () => {
    expect(formatMoney(1234.5, "USD")).toBe("$1,234.50");
  });

  it("rejects non numeric amounts", () => {
    expect(() => formatMoney("abc")).toThrow(RangeError);
  });
});

describe("formatDate", () => {
  it("renders date only values as calendar dates", () => {
    expect(formatDate("2026-11-30")).toBe("Nov 30, 2026");
    expect(formatDate("2026-11-30", "America/Los_Angeles")).toBe("Nov 30, 2026");
  });

  it("converts timestamps into the chosen timezone", () => {
    expect(formatDate("2026-11-30T20:00:00Z")).toBe("Dec 1, 2026");
    expect(formatDate("2026-11-30T20:00:00Z", "UTC")).toBe("Nov 30, 2026");
  });

  it("formats date and time with a bullet separator", () => {
    expect(formatDateTime("2026-11-30T14:22:00+08:00")).toBe("Nov 30, 2026 • 2:22 PM");
  });

  it("rejects invalid dates", () => {
    expect(() => formatDate("not a date")).toThrow(RangeError);
  });

  it("formats today's YYYY-MM-DD calendar date in Asia/Manila instead of UTC", () => {
    const earlyMorningPht = new Date("2026-11-30T17:30:00Z"); // Dec 1, 2026 01:30 AM PHT
    expect(todayInTimeZone("Asia/Manila", earlyMorningPht)).toBe("2026-12-01");
    expect(todayInTimeZone("UTC", earlyMorningPht)).toBe("2026-11-30");
  });
});
