import { describe, expect, it } from "vitest";
import {
  extractSubdomainSlug,
  isValidSlug,
  normalizeHost,
  resolveProxyDecision,
  safeNextPath,
  tenantBasePath,
  tenantHref,
} from "./routing";

describe("slug validation", () => {
  it("accepts valid 3-40 char lowercase slugs with single hyphens", () => {
    expect(isValidSlug("cool-air")).toBe(true);
    expect(isValidSlug("abc")).toBe(true);
    expect(isValidSlug("manila-hvac-24")).toBe(true);
  });

  it("rejects reserved, malformed, punycode, or out-of-range slugs", () => {
    expect(isValidSlug("ab")).toBe(false);
    expect(isValidSlug("a".repeat(41))).toBe(false);
    expect(isValidSlug("CoolAir")).toBe(false);
    expect(isValidSlug("-cool")).toBe(false);
    expect(isValidSlug("cool-")).toBe(false);
    expect(isValidSlug("cool--air")).toBe(false);
    expect(isValidSlug("www")).toBe(false);
    expect(isValidSlug("api")).toBe(false);
    expect(isValidSlug("super-admin")).toBe(false);
    expect(isValidSlug("xn--test")).toBe(false);
  });
});

describe("normalizeHost & extractSubdomainSlug", () => {
  it("strips ports and lowercases hosts", () => {
    expect(normalizeHost("CoolAir.localhost:3001")).toBe("coolair.localhost");
    expect(normalizeHost("coolair.aircon.atech.com:443")).toBe("coolair.aircon.atech.com");
    expect(normalizeHost("[::1]:3001")).toBe("[::1]");
  });

  it("extracts slug on configured rootDomain and localhost", () => {
    expect(extractSubdomainSlug("coolair.aircon.atech.com", "aircon.atech.com")).toBe("coolair");
    expect(extractSubdomainSlug("cool-air.localhost:3001", "aircon.atech.com")).toBe("cool-air");
    expect(extractSubdomainSlug("cool-air.lvh.me:3001", "aircon.atech.com")).toBe("cool-air");
  });

  it("returns null for apex, www, vercel.app, IPs, nested subdomains, and reserved slugs", () => {
    expect(extractSubdomainSlug("aircon.atech.com", "aircon.atech.com")).toBeNull();
    expect(extractSubdomainSlug("www.aircon.atech.com", "aircon.atech.com")).toBeNull();
    expect(extractSubdomainSlug("aircon-atech-app.vercel.app", "aircon.atech.com")).toBeNull();
    expect(extractSubdomainSlug("localhost:3001", "aircon.atech.com")).toBeNull();
    expect(extractSubdomainSlug("127.0.0.1:3001", "aircon.atech.com")).toBeNull();
    expect(extractSubdomainSlug("a.b.aircon.atech.com", "aircon.atech.com")).toBeNull();
    expect(extractSubdomainSlug("admin.aircon.atech.com", "aircon.atech.com")).toBeNull();
    expect(extractSubdomainSlug("super-admin.localhost:3001", "aircon.atech.com")).toBeNull();
  });
});

describe("resolveProxyDecision", () => {
  it("rewrites subdomain root and nested paths to /sites/[slug]", () => {
    expect(
      resolveProxyDecision({ host: "coolair.aircon.atech.com", pathname: "/", rootDomain: "aircon.atech.com" }),
    ).toEqual({
      type: "rewrite",
      destination: "/sites/coolair",
      slug: "coolair",
      mode: "subdomain",
    });

    expect(
      resolveProxyDecision({
        host: "coolair.localhost:3001",
        pathname: "/admin/login",
        rootDomain: "aircon.atech.com",
      }),
    ).toEqual({
      type: "rewrite",
      destination: "/sites/coolair/admin/login",
      slug: "coolair",
      mode: "subdomain",
    });
  });

  it("does not double-prefix if pathname already starts with /sites/[slug]", () => {
    expect(
      resolveProxyDecision({
        host: "coolair.localhost:3001",
        pathname: "/sites/coolair/admin",
        rootDomain: "aircon.atech.com",
      }),
    ).toEqual({
      type: "rewrite",
      destination: "/sites/coolair/admin",
      slug: "coolair",
      mode: "subdomain",
    });
  });

  it("passes /api and /ph-address through without rewriting on tenant subdomains", () => {
    expect(
      resolveProxyDecision({
        host: "coolair.localhost:3012",
        pathname: "/ph-address/index.json",
        rootDomain: "aircon.atech.com",
      }),
    ).toEqual({
      type: "next",
      slug: "coolair",
      mode: "subdomain",
    });

    expect(
      resolveProxyDecision({
        host: "coolair.localhost:3012",
        pathname: "/api/geo/reverse",
        rootDomain: "aircon.atech.com",
      }),
    ).toEqual({
      type: "next",
      slug: "coolair",
      mode: "subdomain",
    });
  });

  it("blocks /super-admin on tenant subdomains", () => {
    expect(
      resolveProxyDecision({
        host: "coolair.aircon.atech.com",
        pathname: "/super-admin",
        rootDomain: "aircon.atech.com",
      }),
    ).toEqual({
      type: "not_found",
      slug: "coolair",
      mode: "subdomain",
    });
  });

  it("passes through path-based routes on vercel.app and localhost", () => {
    expect(
      resolveProxyDecision({
        host: "aircon-atech-app.vercel.app",
        pathname: "/sites/coolair/admin/login",
        rootDomain: "aircon.atech.com",
      }),
    ).toEqual({
      type: "next",
      slug: "coolair",
      mode: "path",
    });

    expect(
      resolveProxyDecision({
        host: "localhost:3001",
        pathname: "/super-admin/login",
        rootDomain: "aircon.atech.com",
      }),
    ).toEqual({
      type: "next",
      slug: null,
      mode: "path",
    });
  });
});

describe("tenantHref, tenantBasePath & safeNextPath", () => {
  it("builds hrefs cleanly for both path and subdomain modes", () => {
    expect(tenantBasePath("coolair", "path")).toBe("/sites/coolair");
    expect(tenantBasePath("coolair", "subdomain")).toBe("");
    expect(tenantHref("coolair", "path", "")).toBe("/sites/coolair");
    expect(tenantHref("coolair", "path", "/admin/login")).toBe("/sites/coolair/admin/login");
    expect(tenantHref("coolair", "subdomain", "")).toBe("/");
    expect(tenantHref("coolair", "subdomain", "/admin/login")).toBe("/admin/login");
  });

  it("prevents open redirects via safeNextPath", () => {
    expect(safeNextPath("/sites/coolair/admin/settings", "/sites/coolair/admin", "/sites/coolair/admin")).toBe(
      "/sites/coolair/admin/settings",
    );
    expect(safeNextPath("https://evil.example", "/sites/coolair/admin", "/sites/coolair/admin")).toBe(
      "/sites/coolair/admin",
    );
    expect(safeNextPath("//evil.example/admin", "/sites/coolair/admin", "/sites/coolair/admin")).toBe(
      "/sites/coolair/admin",
    );
    expect(safeNextPath("/super-admin", "/sites/coolair/admin", "/sites/coolair/admin")).toBe(
      "/sites/coolair/admin",
    );
  });
});
