import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import type { PaginationMeta } from "@/lib/crm";

export type InvoiceDocumentType = "invoice" | "job_order";
export type InvoiceStatus = "draft" | "issued" | "partially_paid" | "paid" | "void";
export type InvoiceItemType = "unit_sale" | "service" | "parts" | "other";

export interface InvoiceItem {
  id: number;
  customer_unit_id: number | null;
  service_log_id: number | null;
  item_type: InvoiceItemType;
  description: string;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  line_total: number;
  sort_order: number;
}

export interface InvoicePostedPayment {
  id: number;
  payment_date: string;
  amount: number;
  currency: string;
  method: "cash" | "gcash" | "bank_transfer" | "other";
  reference_number: string | null;
  or_number: string | null;
  status: "posted" | "voided";
  notes: string | null;
  created_at: string | null;
}

export interface TenantInvoice {
  id: number;
  business_id: number;
  customer_id: number;
  invoice_number: string;
  document_type: InvoiceDocumentType;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string | null;
  currency: string;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  notes: string | null;
  issued_at: string | null;
  voided_at: string | null;
  void_reason?: string | null;
  created_at: string | null;
  customer_name: string | null;
  customer_code: string | null;
  customer_phone: string | null;
  customer_email?: string | null;
  customer_address?: string | null;
  item_count: number;
  items?: InvoiceItem[];
  payments?: InvoicePostedPayment[];
}

export interface InvoiceSummary {
  total_billed: number;
  total_collected: number;
  total_ar_balance: number;
}

export interface InvoiceFilters {
  q?: string;
  document_type?: string;
  status?: string;
  payable?: boolean;
  customer_id?: number;
  page?: number;
  per_page?: number;
}

export const DOCUMENT_TYPE_LABELS: Record<InvoiceDocumentType, string> = {
  invoice: "Invoice",
  job_order: "Job Order",
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: "Draft",
  issued: "Issued (Unpaid)",
  partially_paid: "Partially Paid",
  paid: "Paid",
  void: "Void",
};

export const INVOICE_ITEM_TYPE_LABELS: Record<InvoiceItemType, string> = {
  unit_sale: "AC Unit Sale",
  service: "Servicing / Labor",
  parts: "Parts / Freon",
  other: "Other Charge",
};

export async function fetchTenantInvoices(
  token: string,
  filters: InvoiceFilters,
): Promise<{
  items: TenantInvoice[];
  meta: PaginationMeta;
  summary: InvoiceSummary;
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.document_type) qs.set("document_type", filters.document_type);
  if (filters.status) qs.set("status", filters.status);
  if (filters.payable) qs.set("payable", "1");
  if (filters.customer_id && filters.customer_id > 0) qs.set("customer_id", String(filters.customer_id));
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  const perPage = filters.per_page && filters.per_page > 0 ? Math.min(filters.per_page, 50) : 20;
  qs.set("per_page", String(perPage));
  const str = qs.toString();

  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }

  const defaultSummary: InvoiceSummary = {
    total_billed: 0,
    total_collected: 0,
    total_ar_balance: 0,
  };

  try {
    const res = await fetch(`${getServerApiUrl()}/invoices${str ? `?${str}` : ""}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: TenantInvoice[];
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
          total_billed: Number(rawSummary.total_billed ?? 0),
          total_collected: Number(rawSummary.total_collected ?? 0),
          total_ar_balance: Number(rawSummary.total_ar_balance ?? 0),
        },
        error: null,
      };
    }

    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      summary: defaultSummary,
      error: json?.error?.message ?? "Unable to load job orders and invoices.",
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

/**
 * Fetch all payable (issued / partially_paid with balance_due > 0) invoices
 * across pages (50 per page, capped at maxPages) for the AR Payment posting picker.
 */
export async function fetchAllPayableInvoices(token: string, maxPages = 10) {
  const first = await fetchTenantInvoices(token, { payable: true, page: 1, per_page: 50 });
  if (first.error || first.meta.total_pages <= 1) {
    return first;
  }
  const pagesToFetch = Math.min(first.meta.total_pages, maxPages);
  const rest = await Promise.all(
    Array.from({ length: pagesToFetch - 1 }, (_, i) =>
      fetchTenantInvoices(token, { payable: true, page: i + 2, per_page: 50 }),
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
    summary: first.summary,
    error: null,
  };
}
