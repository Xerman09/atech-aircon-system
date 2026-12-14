import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import type { PaginationMeta } from "@/lib/crm";

export type QuotationStatus = "draft" | "sent" | "approved" | "declined" | "converted";
export type QuotationType = "maintenance" | "repair" | "installation" | "other";

export interface QuotationAttachment {
  filename: string;
  caption: string | null;
  mime: string;
  size_bytes: number;
  url: string;
}

export interface QuotationItem {
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export interface QuotationServiceRate {
  description: string;
  unit_label: string;
  unit_rate: number;
}

export interface TenantQuotation {
  id: number;
  business_id: number;
  customer_id: number | null;
  quote_number: string;
  quote_date: string;
  valid_until: string | null;
  status: QuotationStatus;
  quotation_type?: QuotationType;
  client_name: string;
  client_address: string | null;
  subject: string;
  intro_text: string | null;
  rate_section_title: string;
  items: QuotationItem[];
  service_rates: QuotationServiceRate[];
  inclusions: string[];
  terms: string[];
  attachments?: QuotationAttachment[];
  signatory_name: string | null;
  signatory_title: string | null;
  currency: string;
  subtotal: number;
  total_amount: number;
  converted_invoice_id: number | null;
  converted_invoice_number: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface QuotationSummary {
  total_count: number;
  total_quoted: number;
  approved_count: number;
  open_count: number;
}

export interface QuotationFilters {
  q?: string;
  status?: string;
  customer_id?: number;
  page?: number;
  per_page?: number;
}

export const QUOTATION_STATUS_LABELS: Record<QuotationStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  approved: "Approved",
  declined: "Declined",
  converted: "Converted to Invoice",
};

export const QUOTATION_TYPE_LABELS: Record<QuotationType, string> = {
  maintenance: "Maintenance & Cleaning",
  repair: "Repair & Replacement",
  installation: "Installation & Relocation",
  other: "Custom Quotation",
};

/** Pre-filled Philippine Office Aircon Maintenance Quotation template. */
export const AC_MAINTENANCE_QUOTE_TEMPLATE = {
  quotation_type: "maintenance" as QuotationType,
  subject: "QUOTATION FOR OFFICE AIRCONDITIONING MAINTENANCE",
  intro_text:
    "We are pleased to submit our quotation for the preventive maintenance and cleaning of your office air-conditioning units.",
  rate_section_title: "CLEANING RATE",
  items: [
    { description: "Wall Mounted Split Type", quantity: 1, unit_price: 800 },
    { description: "Window Type", quantity: 1, unit_price: 600 },
    { description: "Relocation Split Wall Mounted Type", quantity: 1, unit_price: 5500 },
  ],
  service_rates: [
    { description: "Split-Type Aircon Check-Up", unit_label: "Per Unit", unit_rate: 550 },
    { description: "Window-Type Aircon Check-Up", unit_label: "Per Unit", unit_rate: 450 },
  ],
  inclusions: [
    "Cleaning of air filters.",
    "Cleaning of evaporator and condenser coils.",
    "Cleaning of drainage system.",
    "Checking of electrical connections.",
    "Inspection of refrigerant condition.",
    "Performance testing after maintenance.",
  ],
  terms: [
    "Quotation is valid for fifteen (15) days.",
    "Additional repairs and replacement of parts are not included.",
    "Any additional work requires prior approval from the client.",
    "Payment terms: Upon completion of service and submission of invoice.",
  ],
  signatory_title: "Head Aircon Technician",
};

/** Pre-filled Aircon Repair / Replacement Quotation template with photo support. */
export const AC_REPAIR_QUOTE_TEMPLATE = {
  quotation_type: "repair" as QuotationType,
  subject: "REPAIR OF AIRCONDITIONING UNIT",
  intro_text:
    "We are pleased to submit our quotation for the repair and replacement of the defective air-conditioning unit components.",
  rate_section_title: "REPAIR & REPLACEMENT",
  items: [
    {
      description: "Repair & Replacement of Communication Wire (5M) and Labor (1 unit)",
      quantity: 1,
      unit_price: 3000,
    },
  ],
  service_rates: [] as QuotationServiceRate[],
  inclusions: [] as string[],
  terms: [
    "Quotation is valid for fifteen (15) days.",
    "Additional repairs and replacement of parts are not included.",
    "Any additional work requires prior approval from the client.",
    "Payment terms: Upon completion of service and submission of invoice.",
  ],
  signatory_title: "Head Aircon Technician",
};

export function quotationAttachmentSrc(quotationId: number, filename: string): string {
  return `/api/quotations/${quotationId}/attachments/${encodeURIComponent(filename)}`;
}

export async function fetchTenantQuotations(
  token: string,
  filters: QuotationFilters,
): Promise<{
  items: TenantQuotation[];
  meta: PaginationMeta;
  summary: QuotationSummary;
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.status) qs.set("status", filters.status);
  if (filters.customer_id) qs.set("customer_id", String(filters.customer_id));
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  qs.set("per_page", String(filters.per_page ?? 20));
  const str = qs.toString();

  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }

  const defaultSummary: QuotationSummary = {
    total_count: 0,
    total_quoted: 0,
    approved_count: 0,
    open_count: 0,
  };

  try {
    const res = await fetch(`${getServerApiUrl()}/quotations${str ? `?${str}` : ""}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: TenantQuotation[];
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
          total_count: Number(rawSummary.total_count ?? 0),
          total_quoted: Number(rawSummary.total_quoted ?? 0),
          approved_count: Number(rawSummary.approved_count ?? 0),
          open_count: Number(rawSummary.open_count ?? 0),
        },
        error: null,
      };
    }

    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      summary: defaultSummary,
      error: json?.error?.message ?? "Unable to load quotations.",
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
