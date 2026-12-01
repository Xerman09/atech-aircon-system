import { apiFetch } from "@/lib/api";

export type BusinessStatus = "pending" | "active" | "suspended" | "closed";
export type SubscriptionPlan = "free" | "starter" | "pro" | "enterprise";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "cancelled" | "expired";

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
    enterprise: number;
  };
  users: {
    total: number;
    business_admins: number;
    staff: number;
  };
  recent_registrations_30d: number;
}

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

export interface PlanModuleDefinition {
  key: string;
  label: string;
  category: string;
  phase: string;
  description: string;
}

export interface PlanDefinition {
  plan_key: SubscriptionPlan;
  name: string;
  tagline: string;
  monthly_price_php: number | null;
  max_users: number | null;
  allow_custom_branding: boolean;
  allow_subdomain: boolean;
  modules: Record<string, boolean>;
  enabled_modules: string[];
  business_count: number;
  sort_order: number;
  updated_at: string | null;
}

export interface SuperAdminPlansData {
  plans: PlanDefinition[];
  module_catalog: PlanModuleDefinition[];
}

export async function fetchSuperAdminPlans(token: string): Promise<{
  data: SuperAdminPlansData | null;
  error: string | null;
}> {
  const res = await apiFetch<SuperAdminPlansData>("/super-admin/plans", { token });
  if (!res.ok || !res.data) {
    return { data: null, error: res.errorMessage ?? "Unable to load subscription plan definitions." };
  }
  return { data: res.data, error: null };
}

export interface AuditLogItem {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  business_id: number | null;
  business_name: string | null;
  business_slug: string | null;
  actor_name: string | null;
  actor_email: string | null;
  ip_address: string | null;
  request_id: string | null;
  created_at: string | null;
}

export interface AuditLogFilters {
  q?: string;
  action?: string;
  page?: number;
}

export interface AuditLogsMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  actions: string[];
}

export async function fetchSuperAdminAuditLogs(
  token: string,
  filters: AuditLogFilters,
): Promise<{
  items: AuditLogItem[];
  meta: AuditLogsMeta;
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.action) qs.set("action", filters.action);
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  qs.set("per_page", "25");

  const path = `/super-admin/audit-logs?${qs.toString()}`;
  const res = await apiFetchWithMeta<AuditLogItem[]>(path, token);
  if (!res.ok) {
    return {
      items: [],
      meta: { page: 1, per_page: 25, total: 0, total_pages: 1, actions: [] },
      error: res.errorMessage ?? "Unable to load audit logs.",
    };
  }

  return {
    items: res.data ?? [],
    meta: {
      page: Number(res.meta?.page ?? 1),
      per_page: Number(res.meta?.per_page ?? 25),
      total: Number(res.meta?.total ?? 0),
      total_pages: Number(res.meta?.total_pages ?? 1),
      actions: Array.isArray(res.meta?.actions) ? res.meta!.actions.map(String) : [],
    },
    error: null,
  };
}

export interface SystemHealthData {
  status: string;
  api_version: string;
  php_version: string;
  app_env: string;
  timezone: string;
  server_time: string | null;
  checks: {
    database: boolean;
    storage_writable: boolean;
  };
  counts: {
    audit_logs: number;
    active_sessions: number;
    inquiries: number;
    invoices: number;
  };
}

export async function fetchSuperAdminSystemHealth(token: string): Promise<{
  data: SystemHealthData | null;
  error: string | null;
}> {
  const res = await apiFetch<SystemHealthData>("/super-admin/system-health", { token });
  if (!res.ok || !res.data) {
    return { data: null, error: res.errorMessage ?? "Unable to load system health telemetry." };
  }
  return { data: res.data, error: null };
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

async function apiFetchWithMeta<T>(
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

export type SubscriptionInvoiceStatus = "open" | "partially_paid" | "paid" | "overdue" | "void";
export type SubscriptionPaymentMethod = "cash" | "gcash" | "bank_transfer" | "card" | "other";

export interface SubscriptionBillingSummary {
  collected_revenue: number;
  payment_count: number;
  billed_in_period: number;
  total_unpaid_balance: number;
  overdue_balance: number;
  unpaid_business_count: number;
  open_invoice_count: number;
  monthly_recurring_run_rate: number;
}

export interface UnpaidSubscriptionCustomer {
  business_id: number;
  business_name: string;
  business_slug: string;
  business_status: BusinessStatus;
  subscription_plan: SubscriptionPlan;
  subscription_status: SubscriptionStatus;
  phone: string | null;
  owner_name: string | null;
  owner_email: string | null;
  open_invoice_count: number;
  overdue_invoice_count: number;
  total_billed: number;
  total_paid: number;
  total_balance_due: number;
  overdue_balance: number;
  oldest_due_date: string | null;
  max_days_overdue: number;
}

export interface MonthlyProfitLog {
  month: string;
  collected_profit: number;
  payment_count: number;
  paying_businesses: number;
}

export interface SubscriptionInvoiceItem {
  id: number;
  business_id: number;
  business_name: string;
  business_slug: string;
  invoice_number: string;
  plan_key: SubscriptionPlan;
  billing_period_start: string;
  billing_period_end: string;
  issue_date: string;
  due_date: string;
  amount_due: number;
  amount_paid: number;
  balance_due: number;
  status: SubscriptionInvoiceStatus;
  days_overdue: number;
  notes: string | null;
  created_at: string;
}

export interface SubscriptionPaymentItem {
  id: number;
  subscription_invoice_id: number;
  invoice_number: string;
  plan_key: string;
  business_id: number;
  business_name: string;
  business_slug: string;
  payment_date: string;
  amount: number;
  method: SubscriptionPaymentMethod;
  reference_number: string | null;
  or_number: string | null;
  notes: string | null;
  created_at: string;
}

export interface SubscriptionBillingData {
  summary: SubscriptionBillingSummary;
  unpaid_customers: UnpaidSubscriptionCustomer[];
  monthly_logs: MonthlyProfitLog[];
  invoices: SubscriptionInvoiceItem[];
  payments: SubscriptionPaymentItem[];
}

export interface SubscriptionBillingFilters {
  date_from?: string;
  date_to?: string;
  status?: string;
  q?: string;
  page?: number;
  per_page?: number;
}

export async function fetchSubscriptionBilling(
  token: string,
  filters: SubscriptionBillingFilters = {},
): Promise<{
  data: SubscriptionBillingData | null;
  meta: { page: number; per_page: number; total: number; total_pages: number; as_of: string | null };
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.date_from) qs.set("date_from", filters.date_from);
  if (filters.date_to) qs.set("date_to", filters.date_to);
  if (filters.status) qs.set("status", filters.status);
  if (filters.q) qs.set("q", filters.q);
  const perPage = filters.per_page && filters.per_page > 0 && filters.per_page <= 50 ? filters.per_page : 20;
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  qs.set("per_page", String(perPage));

  const query = qs.toString();
  const res = await apiFetchWithMeta<SubscriptionBillingData>(
    `/super-admin/subscription-billing${query ? `?${query}` : ""}`,
    token,
  );

  if (!res.ok || !res.data) {
    return {
      data: null,
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1, as_of: null },
      error: res.errorMessage ?? "Unable to load subscription billing and profit logs.",
    };
  }

  return {
    data: res.data,
    meta: {
      page: Number(res.meta?.page ?? 1),
      per_page: Number(res.meta?.per_page ?? 20),
      total: Number(res.meta?.total ?? 0),
      total_pages: Number(res.meta?.total_pages ?? 1),
      as_of: typeof res.meta?.as_of === "string" ? res.meta.as_of : null,
    },
    error: null,
  };
}
