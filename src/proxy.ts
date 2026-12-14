import { NextResponse, type NextRequest } from "next/server";
import { appConfig } from "@/lib/config";
import {
  resolveProxyDecision,
  TENANT_ROUTING_MODE_HEADER,
  TENANT_SLUG_HEADER,
} from "@/lib/routing";

function resolveOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

function buildContentSecurityPolicy(): string {
  const apiOrigin = resolveOrigin(appConfig.publicApiUrl);
  const isProd = process.env.NODE_ENV === "production";
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    ...(isProd ? [] : ["'unsafe-eval'"]),
    "https://challenges.cloudflare.com",
  ].join(" ");
  const imgSrc = [
    "'self'",
    "data:",
    "blob:",
    "https://*.tile.openstreetmap.org",
    ...(apiOrigin ? [apiOrigin] : []),
  ].join(" ");
  const connectSrc = [
    "'self'",
    ...(apiOrigin ? [apiOrigin] : []),
    "https://challenges.cloudflare.com",
  ].join(" ");

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "frame-src https://challenges.cloudflare.com",
  ].join("; ");
}

const CONTENT_SECURITY_POLICY = buildContentSecurityPolicy();

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  response.headers.set("Content-Security-Policy", CONTENT_SECURITY_POLICY);
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return response;
}

/**
 * Next.js 16 Proxy: supports both path-based routing (`/sites/[slug]`, `/sites/[slug]/admin`, `/super-admin`)
 * on `.vercel.app` / `localhost` and wildcard subdomain routing (`{slug}.aircon.atech.com`, `{slug}.localhost`).
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const decision = resolveProxyDecision({
    host,
    pathname: request.nextUrl.pathname,
    rootDomain: appConfig.rootDomain,
  });

  if (decision.type === "not_found") {
    return applySecurityHeaders(new NextResponse("Not Found", { status: 404 }));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(TENANT_ROUTING_MODE_HEADER, decision.mode);
  if (decision.slug) {
    requestHeaders.set(TENANT_SLUG_HEADER, decision.slug);
  } else {
    requestHeaders.delete(TENANT_SLUG_HEADER);
  }

  if (decision.type === "rewrite") {
    const url = request.nextUrl.clone();
    url.pathname = decision.destination;
    return applySecurityHeaders(
      NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
      }),
    );
  }

  return applySecurityHeaders(
    NextResponse.next({
      request: { headers: requestHeaders },
    }),
  );
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|ph-address/|favicon\\.ico|icon\\.svg|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpg|jpeg|webp|svg|ico|css|js|map|json)$).*)",
  ],
};
