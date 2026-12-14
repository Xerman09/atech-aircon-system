import { describe, expect, it } from "vitest";
import { amountToWords } from "./amount-words";

describe("amountToWords", () => {
  it("converts whole peso amounts to formal English words", () => {
    expect(amountToWords(29100, "PHP")).toBe("Twenty Nine Thousand One Hundred Pesos Only");
    expect(amountToWords(3000, "PHP")).toBe("Three Thousand Pesos Only");
    expect(amountToWords(0, "PHP")).toBe("Zero Pesos Only");
  });

  it("includes centavos in XX/100 format when present", () => {
    expect(amountToWords(1250.5, "PHP")).toBe("One Thousand Two Hundred Fifty Pesos and 50/100 Only");
  });
});
