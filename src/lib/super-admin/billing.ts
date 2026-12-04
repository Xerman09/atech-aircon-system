import { apiFetchWithMeta, type BusinessStatus, type SubscriptionPlan, type SubscriptionStatus } from "./shared";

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
