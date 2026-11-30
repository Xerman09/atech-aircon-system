import { headers } from "next/headers";
import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    request_id?: string;
  };
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  errorCode: string | null;
  errorMessage: string | null;
  details: Record<string, unknown>;
}

export interface CoverageArea {
  city: string;
  barangays: string[];
}

export interface PublicBusiness {
  slug: string;
  name: string;
  status: "active" | "pending";
  phone: string | null;
  email: string | null;
  address_line: string | null;
  barangay: string | null;
  city: string | null;
  province: string | null;
  logo_path: string | null;
  primary_color: string | null;
  accent_color: string | null;
  timezone: string;
  currency: string;
  coverage_areas: CoverageArea[];
}

export interface UserBusinessSummary {
  id: number;
  slug: string;
  name: string;
  status: string;
  timezone: string;
  currency: string;
}

export interface UserProfile {
  id: number;
  role: "super_admin" | "business_admin" | "staff";
  full_name: string;
  email: string;
  phone: string | null;
  timezone: string;
  mfa_enabled: boolean;
  last_login_at: string | null;
  business: UserBusinessSummary | null;
}

export interface LoginPayload {
  token: string;
  token_type: "Bearer";
  expires_at: string;
  user: UserProfile;
}

/** Extract the visitor's IP from incoming proxy headers for BFF rate-limit forwarding. */
async function resolveVisitorIp(): Promise<string | null> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for");
    if (forwarded) {
      const first = forwarded.split(",")[0]?.trim();
      if (first) return first;
    }
    const real = h.get("x-real-ip")?.trim();
    return real || null;
  } catch {
    return null;
  }
}

/**
 * Server-side BFF call to the PHP REST API.
 * Attaches X-BFF-Secret + X-Client-IP when configured so per-IP rate limits track visitors instead of the Next.js server.
 */
export async function apiFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    token?: string | null;
  } = {},
): Promise<ApiResult<T>> {
  const base = getServerApiUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const reqHeaders = new Headers({ Accept: "application/json" });

  if (options.body !== undefined) {
    reqHeaders.set("Content-Type", "application/json");
  }
  if (options.token) {
    reqHeaders.set("Authorization", `Bearer ${options.token}`);
  }

  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
    const ip = await resolveVisitorIp();
    if (ip) {
      reqHeaders.set("X-Client-IP", ip);
    }
  }

  try {
    const res = await fetch(`${base}${cleanPath}`, {
      method: options.method ?? "GET",
      headers: reqHeaders,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
    if (res.ok && json?.success) {
      return {
        ok: true,
        status: res.status,
        data: (json.data ?? null) as T | null,
        errorCode: null,
        errorMessage: null,
        details: {},
      };
    }

    return {
      ok: false,
      status: res.status,
      data: null,
      errorCode: json?.error?.code ?? "request_failed",
      errorMessage: json?.error?.message ?? "Something went wrong. Please try again.",
      details: json?.error?.details ?? {},
    };
  } catch {
    return {
      ok: false,
      status: 503,
      data: null,
      errorCode: "network_error",
      errorMessage: "Unable to reach the server right now. Please try again in a moment.",
      details: {},
    };
  }
}

export async function fetchPublicBusiness(slug: string): Promise<{
  business: PublicBusiness | null;
  error: string | null;
  notFound: boolean;
}> {
  const res = await apiFetch<PublicBusiness>(`/public/businesses/${encodeURIComponent(slug)}`);
  if (res.ok && res.data) {
    return { business: res.data, error: null, notFound: false };
  }
  if (res.status === 404) {
    return { business: null, error: null, notFound: true };
  }
  return { business: null, error: res.errorMessage ?? "Unable to load business profile.", notFound: false };
}
