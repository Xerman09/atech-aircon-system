import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import type { PaginationMeta } from "@/lib/crm";

export type PaymentMethod = "cash" | "gcash" | "bank_transfer" | "other";
export type PaymentStatus = "posted" | "voided";

export interface TenantPayment {
  id: number;
  business_id: number;
  invoice_id: number;
  customer_id: number;
  payment_date: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  reference_number: string | null;
  or_number: string | null;
  idempotency_key: string;
  status: PaymentStatus;
  voided_at: string | null;
  void_reason: string | null;
  notes: string | null;
  created_at: string | null;
  invoice_number: string | null;
  document_type: string | null;
  invoice_total_amount: number | null;
  invoice_balance_due: number | null;
  invoice_status: string | null;
  customer_name: string | null;
  customer_code: string | null;
  customer_phone: string | null;
}

export interface PaymentSummary {
  total_posted: number;
  payment_count: number;
  cash_total: number;
  gcash_total: number;
  bank_transfer_total: number;
}

export interface PaymentFilters {
  q?: string;
  method?: string;
  status?: string;
  invoice_id?: number;
  customer_id?: number;
  page?: number;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  gcash: "GCash",
  bank_transfer: "Bank Transfer",
  other: "Other Method",
};

export async function fetchTenantPayments(
  token: string,
  filters: PaymentFilters,
): Promise<{
  items: TenantPayment[];
  meta: PaginationMeta;
  summary: PaymentSummary;
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.method) qs.set("method", filters.method);
  if (filters.status) qs.set("status", filters.status);
  if (filters.invoice_id && filters.invoice_id > 0) qs.set("invoice_id", String(filters.invoice_id));
  if (filters.customer_id && filters.customer_id > 0) qs.set("customer_id", String(filters.customer_id));
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  qs.set("per_page", "20");
  const str = qs.toString();

  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }

  const defaultSummary: PaymentSummary = {
    total_posted: 0,
    payment_count: 0,
    cash_total: 0,
    gcash_total: 0,
    bank_transfer_total: 0,
  };

  try {
    const res = await fetch(`${getServerApiUrl()}/payments${str ? `?${str}` : ""}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: TenantPayment[];
      meta?: Record<string, unknown>;
      error?: { message?: string };
    } | null;

    if (res.ok && json?.success) {
      const rawSummary = (json.meta?.summary ?? {}) as Record<string, unknown>;
      return {
        items: json.data ?? [],
        meta: {
          page: Number(json.meta?.page ?? 1),
          per_page: Number(json.meta?.per_page ?? 20),
          total: Number(json.meta?.total ?? 0),
          total_pages: Number(json.meta?.total_pages ?? 1),
        },
        summary: {
          total_posted: Number(rawSummary.total_posted ?? 0),
          payment_count: Number(rawSummary.payment_count ?? 0),
          cash_total: Number(rawSummary.cash_total ?? 0),
          gcash_total: Number(rawSummary.gcash_total ?? 0),
          bank_transfer_total: Number(rawSummary.bank_transfer_total ?? 0),
        },
        error: null,
      };
    }

    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      summary: defaultSummary,
      error: json?.error?.message ?? "Unable to load AR payment ledger.",
    };
  } catch {
    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      summary: defaultSummary,
      error: "Unable to reach the server right now.",
    };
  }
}
