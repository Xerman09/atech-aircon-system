import { apiFetchWithMeta, type BusinessStatus, type SubscriptionPlan, type SubscriptionStatus } from "./shared";

export interface SuperAdminBusiness {
  id: number;
  slug: string;
  name: string;
  status: BusinessStatus;
  subscription_plan: SubscriptionPlan;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: string | null;
  email: string | null;
  phone: string | null;
  barangay: string | null;
  city: string | null;
  province: string | null;
  timezone: string;
  currency: string;
  approved_at: string | null;
  suspended_at: string | null;
  suspension_reason: string | null;
  created_at: string | null;
  user_count: number;
  owner_name: string | null;
  owner_email: string | null;
}

export interface BusinessesMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface BusinessFilters {
  q?: string;
  status?: string;
  plan?: string;
  subscription_status?: string;
  page?: number;
  per_page?: number;
}

export async function fetchSuperAdminBusinesses(
  token: string,
  filters: BusinessFilters,
): Promise<{
  items: SuperAdminBusiness[];
  meta: BusinessesMeta;
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.status) qs.set("status", filters.status);
  if (filters.plan) qs.set("plan", filters.plan);
  if (filters.subscription_status) qs.set("subscription_status", filters.subscription_status);
  const perPage = filters.per_page && filters.per_page > 0 && filters.per_page <= 50 ? filters.per_page : 20;
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  qs.set("per_page", String(perPage));

  const query = qs.toString();
  const path = `/super-admin/businesses${query ? `?${query}` : ""}`;

  // Fetch raw envelope so we preserve pagination meta.
  const res = await apiFetchWithMeta<SuperAdminBusiness[]>(path, token);
  if (!res.ok) {
    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      error: res.errorMessage ?? "Unable to load registered businesses.",
    };
  }

  return {
    items: res.data ?? [],
    meta: {
      page: Number(res.meta?.page ?? 1),
      per_page: Number(res.meta?.per_page ?? 20),
      total: Number(res.meta?.total ?? 0),
      total_pages: Number(res.meta?.total_pages ?? 1),
    },
    error: null,
  };
}
