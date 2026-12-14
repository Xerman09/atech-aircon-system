import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import type { ServiceTypeCode } from "@/lib/inquiry-actions";

export type InquiryStatus = "new" | "contacted" | "converted" | "closed" | "spam";

export interface TenantInquiry {
  id: number;
  business_id: number;
  full_name: string;
  phone: string;
  email: string | null;
  address_line: string | null;
  barangay: string | null;
  city: string | null;
  service_type: ServiceTypeCode;
  preferred_date: string | null;
  message: string | null;
  status: InquiryStatus;
  converted_customer_id: number | null;
  converted_at: string | null;
  consent_given: boolean;
  consent_version: string | null;
  consent_at: string | null;
  source: string;
  created_at: string | null;
}

export type CustomerType = "person" | "company";

export interface TenantCustomer {
  id: number;
  business_id: number;
  customer_code: string | null;
  customer_type?: CustomerType;
  company_name?: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  address_line: string | null;
  barangay: string | null;
  city: string | null;
  province: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  payment_terms?: string | null;
  source_inquiry_id: number | null;
  consent_at: string | null;
  created_at: string | null;
  unit_count: number;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface InquiryFilters {
  q?: string;
  status?: string;
  service_type?: string;
  page?: number;
}

export interface CustomerFilters {
  q?: string;
  geotagged?: string;
  page?: number;
  per_page?: number;
}

/** Build an external navigation URL (Google Maps Directions) for a geotagged customer. */
export function buildNavigationUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
}

async function fetchPaginated<T>(
  path: string,
  token: string,
): Promise<{
  items: T[];
  meta: PaginationMeta;
  error: string | null;
}> {
  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }
  try {
    const res = await fetch(`${getServerApiUrl()}${path}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: T[];
      meta?: Record<string, unknown>;
      error?: { message?: string };
    } | null;

    if (res.ok && json?.success) {
      return {
        items: json.data ?? [],
        meta: {
          page: Number(json.meta?.page ?? 1),
          per_page: Number(json.meta?.per_page ?? 20),
          total: Number(json.meta?.total ?? 0),
          total_pages: Number(json.meta?.total_pages ?? 1),
        },
        error: null,
      };
    }
    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      error: json?.error?.message ?? "Unable to load records.",
    };
  } catch {
    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      error: "Unable to reach the server right now.",
    };
  }
}

export async function fetchTenantInquiries(token: string, filters: InquiryFilters) {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.status) qs.set("status", filters.status);
  if (filters.service_type) qs.set("service_type", filters.service_type);
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  qs.set("per_page", "20");
  const str = qs.toString();
  return fetchPaginated<TenantInquiry>(`/inquiries${str ? `?${str}` : ""}`, token);
}

export async function fetchTenantCustomers(token: string, filters: CustomerFilters) {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.geotagged === "1" || filters.geotagged === "0") qs.set("geotagged", filters.geotagged);
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  const perPage = filters.per_page && filters.per_page > 0 ? Math.min(filters.per_page, 50) : 20;
  qs.set("per_page", String(perPage));
  const str = qs.toString();
  return fetchPaginated<TenantCustomer>(`/customers${str ? `?${str}` : ""}`, token);
}

/**
 * Fetch paginated customer pages (50 per page, capped at maxPages) for dropdown pickers
 * so tenants with >20 customers can select any active customer when creating invoices.
 */
export async function fetchAllTenantCustomers(
  token: string,
  maxPages = 10,
) {
  const first = await fetchTenantCustomers(token, { page: 1, per_page: 50 });
  if (first.error || first.meta.total_pages <= 1) {
    return first;
  }
  const pagesToFetch = Math.min(first.meta.total_pages, maxPages);
  const rest = await Promise.all(
    Array.from({ length: pagesToFetch - 1 }, (_, i) =>
      fetchTenantCustomers(token, { page: i + 2, per_page: 50 }),
    ),
  );
  const items = [...first.items];
  for (const pageResult of rest) {
    if (!pageResult.error) {
      items.push(...pageResult.items);
    }
  }
  return {
    items,
    meta: first.meta,
    error: null,
  };
}
