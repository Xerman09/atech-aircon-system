import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch, type UserProfile } from "@/lib/api";
import {
  type RoutingMode,
  TENANT_ROUTING_MODE_HEADER,
  tenantHref,
} from "@/lib/routing";

export const SESSION_COOKIE_NAME = "atech_session";

export async function getRoutingMode(): Promise<RoutingMode> {
  const h = await headers();
  return h.get(TENANT_ROUTING_MODE_HEADER) === "subdomain" ? "subdomain" : "path";
}

export async function getSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function setSessionCookie(
  token: string,
  expiresAtIso: string,
  persistent = false,
): Promise<void> {
  const store = await cookies();
  const baseOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };

  if (persistent) {
    const parsed = new Date(expiresAtIso);
    const expires = Number.isNaN(parsed.getTime())
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      : parsed;
    store.set(SESSION_COOKIE_NAME, token, { ...baseOptions, expires });
    return;
  }

  store.set(SESSION_COOKIE_NAME, token, baseOptions);
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/** Fetch the currently authenticated user from the PHP API using the httpOnly cookie token. */
export async function getCurrentUser(): Promise<UserProfile | null> {
  const token = await getSessionToken();
  if (!token) return null;

  const res = await apiFetch<UserProfile>("/auth/me", { token });
  if (!res.ok || !res.data) {
    return null;
  }
  return res.data;
}

/**
 * Require an authenticated tenant user belonging to `slug`.
 * Redirects to the tenant's login page if unauthenticated or signed into a different tenant.
 */
export async function requireTenantSession(slug: string, mode: RoutingMode): Promise<UserProfile> {
  const user = await getCurrentUser();
  const loginUrl = tenantHref(slug, mode, "/admin/login");

  if (!user) {
    redirect(loginUrl);
  }

  if (user.role === "super_admin") {
    redirect("/super-admin");
  }

  if (!user.business || user.business.slug !== slug) {
    redirect(loginUrl);
  }

  return user;
}

/**
 * Require an authenticated super admin user.
 * Redirects to `/super-admin/login` otherwise.
 */
export async function requireSuperAdminSession(): Promise<UserProfile> {
  const user = await getCurrentUser();
  if (!user || user.role !== "super_admin") {
    redirect("/super-admin/login");
  }
  return user;
}
