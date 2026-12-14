/** Types and the paginated-fetch helper shared by every super-admin feature module. */

export type BusinessStatus = "pending" | "active" | "suspended" | "closed";
export type SubscriptionPlan = "free" | "starter" | "pro" | "studio" | "enterprise";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "cancelled" | "expired";

/** Display names, so screens never show the stored keys ("past_due", "pro"). */
export const BUSINESS_STATUS_LABELS: Record<BusinessStatus, string> = {
  pending: "Pending",
  active: "Active",
  suspended: "Suspended",
  closed: "Closed",
};

export const PLAN_NAMES: Record<SubscriptionPlan, string> = {
  free: "Free",
  starter: "Starter",
  pro: "Pro",
  studio: "Studio",
  enterprise: "Enterprise",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  trialing: "Free trial",
  active: "Active",
  past_due: "Past due",
  cancelled: "Cancelled",
  expired: "Expired",
};

export function planName(plan: string): string {
  return PLAN_NAMES[plan as SubscriptionPlan] ?? plan;
}

export function subscriptionStatusLabel(status: string): string {
  return SUBSCRIPTION_STATUS_LABELS[status as SubscriptionStatus] ?? status;
}

/**
 * GET with the raw API envelope so list endpoints keep their pagination `meta`
 * (`apiFetch` returns only `data`).
 */
export async function apiFetchWithMeta<T>(
  path: string,
  token: string,
): Promise<{
  ok: boolean;
  data: T | null;
  meta: Record<string, unknown> | null;
  errorMessage: string | null;
}> {
  const { getBffSharedSecret, getServerApiUrl } = await import("@/lib/config");
  const base = getServerApiUrl();
  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }
  try {
    const res = await fetch(`${base}${path}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: T;
      meta?: Record<string, unknown>;
      error?: { message?: string };
    } | null;
    if (res.ok && json?.success) {
      return {
        ok: true,
        data: (json.data ?? null) as T | null,
        meta: json.meta ?? null,
        errorMessage: null,
      };
    }
    return {
      ok: false,
      data: null,
      meta: null,
      errorMessage: json?.error?.message ?? "Something went wrong. Please try again.",
    };
  } catch {
    return {
      ok: false,
      data: null,
      meta: null,
      errorMessage: "Unable to reach the server right now. Please try again.",
    };
  }
}
