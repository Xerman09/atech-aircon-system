import { describe, expect, it, vi } from "vitest";
import { assertProductionEnv } from "../../next.config";

const good = {
  "VERCEL_ENV": "production",
  "NEXT_PUBLIC_API_URL": "https://api.example.com/v1",
  "NEXT_PUBLIC_APP_URL": "https://app.example.com",
  "NEXT_PUBLIC_MARKETING_URL": "https://example.com",
  "BFF_SHARED_SECRET": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY": "key"
};

describe("assertProductionEnv", () => {
  it("does nothing outside Vercel production", () => {
    expect(() => assertProductionEnv({})).not.toThrow();
    expect(() => assertProductionEnv({ VERCEL_ENV: "preview" })).not.toThrow();
  });

  it("accepts complete settings and rejects each missing or local one", () => {
    expect(() => assertProductionEnv(good)).not.toThrow();
    for (const name of Object.keys(good).filter((k) => k !== "VERCEL_ENV" && k !== "NEXT_PUBLIC_TURNSTILE_SITE_KEY")) {
      expect(() => assertProductionEnv({ ...good, [name]: undefined })).toThrow(name);
    }
    expect(() => assertProductionEnv({ ...good, NEXT_PUBLIC_API_URL: "http://localhost:8000/v1" })).toThrow("NEXT_PUBLIC_API_URL");
  });

  it("warns when the human check has no site key", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    assertProductionEnv({ ...good, NEXT_PUBLIC_TURNSTILE_SITE_KEY: "" });
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
