import { apiFetch } from "@/lib/api";

/** Platform-wide counts for the super-admin overview and sidebar badges. */
export interface PlatformMetrics {
  businesses: {
    total: number;
    pending: number;
    active: number;
    suspended: number;
    closed: number;
  };
  subscriptions: {
    trialing: number;
    active: number;
    past_due: number;
    cancelled: number;
    expired: number;
  };
  plans: {
    free: number;
    starter: number;
    pro: number;
    studio?: number;
    enterprise: number;
  };
  users: {
    total: number;
    business_admins: number;
    staff: number;
  };
  recent_registrations_30d: number;
}

export async function fetchPlatformMetrics(token: string): Promise<{
  data: PlatformMetrics | null;
  error: string | null;
}> {
  const res = await apiFetch<PlatformMetrics>("/super-admin/metrics", { token });
  if (!res.ok || !res.data) {
    return { data: null, error: res.errorMessage ?? "Unable to load platform metrics." };
  }
  return { data: res.data, error: null };
}
