export type RoutingMode = "path" | "subdomain";

export const TENANT_ROUTING_MODE_HEADER = "x-tenant-routing-mode";
export const TENANT_SLUG_HEADER = "x-tenant-slug";

/** Matches api/src/Registration/SlugPolicy.php reserved names. */
export const RESERVED_SLUGS = new Set([
  "admin",
  "administrator",
  "api",
  "app",
  "apps",
  "assets",
  "atech",
  "auth",
  "billing",
  "blog",
  "cdn",
  "dashboard",
  "dev",
  "docs",
  "help",
  "login",
  "logout",
  "mail",
  "register",
  "root",
  "signup",
  "sites",
  "staging",
  "static",
  "status",
  "super-admin",
  "superadmin",
  "support",
  "system",
  "test",
  "uploads",
  "www",
  "aircon",
  "official",
]);

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isValidSlug(slug: string): boolean {
  if (slug.length < 3 || slug.length > 40) return false;
  if (!SLUG_PATTERN.test(slug)) return false;
  if (RESERVED_SLUGS.has(slug) || slug.startsWith("xn--")) return false;
  return true;
}

/** Strip port and lowercase a Host header value. */
export function normalizeHost(hostHeader: string | null | undefined): string {
  if (!hostHeader) return "";
  const first = hostHeader.split(",")[0]?.trim().toLowerCase() ?? "";
  // IPv6 bracketed host like [::1]:3001
  if (first.startsWith("[")) {
    const end = first.indexOf("]");
    return end === -1 ? first : first.slice(0, end + 1);
  }
  return first.replace(/:\d+$/, "");
}

/**
 * Extract a tenant slug from a wildcard subdomain host:
 * - Production/custom domain: `{slug}.{rootDomain}` (e.g. `coolair.aircon.atech.com`)
 * - Local development & E2E: `{slug}.localhost` or `{slug}.lvh.me`
 *
 * Returns null for apex domains, `www`, `.vercel.app` (which uses `/sites/[slug]` path routing),
 * IP addresses, multi-level subdomains, or reserved/invalid slugs.
 */
export function extractSubdomainSlug(hostHeader: string | null | undefined, rootDomain: string): string | null {
  const host = normalizeHost(hostHeader);
  if (!host || host === "localhost" || host === "127.0.0.1" || host === "[::1]") return null;
  if (host.endsWith(".vercel.app")) return null;

  const suffixes = ["localhost", "lvh.me"];
  const cleanRoot = rootDomain.trim().toLowerCase().replace(/^\.+|\.+$/g, "");
  if (cleanRoot && !suffixes.includes(cleanRoot)) {
    suffixes.push(cleanRoot);
  }

  for (const suffix of suffixes) {
    if (host === suffix) return null;
    const dotSuffix = `.${suffix}`;
    if (!host.endsWith(dotSuffix)) continue;
    const sub = host.slice(0, -dotSuffix.length);
    // Reject nested subdomains like a.b.aircon.atech.com
    if (!sub || sub.includes(".")) return null;
    return isValidSlug(sub) ? sub : null;
  }

  return null;
}

export type ProxyDecision =
  | { type: "rewrite"; destination: string; slug: string; mode: "subdomain" }
  | { type: "not_found"; slug: string; mode: "subdomain" }
  | { type: "next"; slug: string | null; mode: RoutingMode };

/**
 * Pure routing decision used by `src/proxy.ts`.
 * - Subdomain requests rewrite `/` -> `/sites/{slug}` and `/admin/login` -> `/sites/{slug}/admin/login`.
 * - `/api/*` and `/ph-address/*` pass through untouched on both path and subdomain hosts.
 * - `/super-admin` on a tenant subdomain is blocked (404) so super-admin is only reachable on platform hosts.
 * - Path-based requests (`/sites/{slug}...`, `/super-admin...`, `/`) pass through untouched.
 */
export function resolveProxyDecision(input: {
  host: string | null | undefined;
  pathname: string;
  rootDomain: string;
}): ProxyDecision {
  const pathname = input.pathname.startsWith("/") ? input.pathname : `/${input.pathname}`;
  const subSlug = extractSubdomainSlug(input.host, input.rootDomain);

  if (subSlug) {
    if (
      pathname === "/api" ||
      pathname.startsWith("/api/") ||
      pathname === "/ph-address" ||
      pathname.startsWith("/ph-address/")
    ) {
      return { type: "next", slug: subSlug, mode: "subdomain" };
    }
    if (pathname === "/super-admin" || pathname.startsWith("/super-admin/")) {
      return { type: "not_found", slug: subSlug, mode: "subdomain" };
    }
    const prefix = `/sites/${subSlug}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return { type: "rewrite", destination: pathname, slug: subSlug, mode: "subdomain" };
    }
    const destination = pathname === "/" ? prefix : `${prefix}${pathname}`;
    return { type: "rewrite", destination, slug: subSlug, mode: "subdomain" };
  }

  const pathMatch = /^\/sites\/([a-z0-9-]+)(?:\/|$)/.exec(pathname);
  return {
    type: "next",
    slug: pathMatch ? pathMatch[1] : null,
    mode: "path",
  };
}

/** Base URL prefix for links inside a tenant route tree. */
export function tenantBasePath(slug: string, mode: RoutingMode): string {
  return mode === "subdomain" ? "" : `/sites/${slug}`;
}

/** Build a tenant-scoped href that works cleanly in both path and subdomain routing modes. */
export function tenantHref(slug: string, mode: RoutingMode, subPath = ""): string {
  const cleanSub = subPath ? (subPath.startsWith("/") ? subPath : `/${subPath}`) : "";
  if (mode === "subdomain") {
    return cleanSub || "/";
  }
  return `/sites/${slug}${cleanSub}`;
}

/**
 * Guard against open redirects on `?next=...` query parameters.
 * Allows only same-origin relative paths under `allowedPrefix`.
 */
export function safeNextPath(next: string | null | undefined, fallback: string, allowedPrefix: string): string {
  if (!next || typeof next !== "string") return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  if (allowedPrefix && trimmed !== allowedPrefix && !trimmed.startsWith(`${allowedPrefix}/`)) {
    return fallback;
  }
  return trimmed;
}
