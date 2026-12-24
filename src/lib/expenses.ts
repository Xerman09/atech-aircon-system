import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import type { PaginationMeta } from "@/lib/crm";

export type ExpenseCategory = "cogs_parts" | "fuel_field_ops" | "overhead";
export type ExpensePaymentMethod =
  | "cash"
  | "gcash"
  | "maya"
  | "bank_transfer"
  | "check"
  | "credit_card"
  | "other";

export interface TenantExpense {
  id: number;
  business_id: number;
  expense_date: string;
  category: ExpenseCategory;
  coa_account_id: number | null;
  coa_code: string | null;
  coa_name: string | null;
  coa_account_type: string | null;
  subcategory: string | null;
  description: string;
  supplier_name: string | null;
  amount: number;
  currency: string;
  payment_method: ExpensePaymentMethod | null;
  /** The account it was paid from; name and digits stay available after the account is removed. */
  bank_account_id: number | null;
  bank_name: string | null;
  bank_account_last4: string | null;
  reference_number: string | null;
  receipt_path: string | null;
  receipt_mime: string | null;
  receipt_size_bytes: number | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ExpenseSummary {
  total_expenses: number;
  expense_count: number;
  cogs_parts_total: number;
  fuel_field_ops_total: number;
  overhead_total: number;
}

export interface ExpenseFilters {
  q?: string;
  category?: string;
  payment_method?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  cogs_parts: "COGS & Parts / Freon",
  fuel_field_ops: "Fuel & Field Ops",
  overhead: "Overhead & Utilities",
};

export const EXPENSE_PAYMENT_METHOD_LABELS: Record<ExpensePaymentMethod, string> = {
  cash: "Cash",
  gcash: "GCash",
  maya: "Maya",
  bank_transfer: "Bank Transfer",
  check: "Check",
  credit_card: "Credit Card",
  other: "Other",
};

export async function fetchTenantExpenses(
  token: string,
  filters: ExpenseFilters,
): Promise<{
  items: TenantExpense[];
  meta: PaginationMeta;
  summary: ExpenseSummary;
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.category) qs.set("category", filters.category);
  if (filters.payment_method) qs.set("payment_method", filters.payment_method);
  if (filters.date_from) qs.set("date_from", filters.date_from);
  if (filters.date_to) qs.set("date_to", filters.date_to);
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

  const defaultSummary: ExpenseSummary = {
    total_expenses: 0,
    expense_count: 0,
    cogs_parts_total: 0,
    fuel_field_ops_total: 0,
    overhead_total: 0,
  };

  try {
    const res = await fetch(`${getServerApiUrl()}/expenses${str ? `?${str}` : ""}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: TenantExpense[];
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
          total_expenses: Number(rawSummary.total_expenses ?? 0),
          expense_count: Number(rawSummary.expense_count ?? 0),
          cogs_parts_total: Number(rawSummary.cogs_parts_total ?? 0),
          fuel_field_ops_total: Number(rawSummary.fuel_field_ops_total ?? 0),
          overhead_total: Number(rawSummary.overhead_total ?? 0),
        },
        error: null,
      };
    }

    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      summary: defaultSummary,
      error: json?.error?.message ?? "Unable to load expenses.",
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
