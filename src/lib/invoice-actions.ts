"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import type {
  InvoiceDocumentType,
  InvoiceItemType,
  TenantInvoice,
} from "@/lib/invoices";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

export interface CreateInvoiceLineInput {
  item_type: InvoiceItemType;
  description: string;
  quantity: number;
  unit_price: number;
  discount_amount: number;
}

export interface CreateInvoiceInput {
  customer_id: number;
  document_type: InvoiceDocumentType;
  status: "draft" | "issued";
  issue_date: string;
  due_date: string | null;
  tax_total: number;
  notes: string | null;
  items: CreateInvoiceLineInput[];
}

export async function createInvoiceAction(
  slug: string,
  input: CreateInvoiceInput,
): Promise<{
  ok: boolean;
  invoice: TenantInvoice | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return {
      ok: false,
      invoice: null,
      error: "Session expired. Please sign in again.",
      fieldErrors: {},
    };
  }

  const res = await apiFetch<TenantInvoice>("/invoices", {
    method: "POST",
    token,
    body: {
      customer_id: input.customer_id,
      document_type: input.document_type,
      status: input.status,
      issue_date: input.issue_date,
      due_date: input.due_date,
      tax_total: input.tax_total,
      notes: input.notes,
      items: input.items,
    },
  });

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      invoice: null,
      error: res.errorMessage ?? "Unable to create invoice.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}/admin/invoices`);
  return { ok: true, invoice: res.data, error: null, fieldErrors: {} };
}

export async function fetchInvoiceDetailAction(
  slug: string,
  invoiceId: number,
): Promise<{ ok: boolean; invoice: TenantInvoice | null; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, invoice: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<TenantInvoice>(`/invoices/${invoiceId}`, { token });
  if (!res.ok || !res.data) {
    return { ok: false, invoice: null, error: res.errorMessage ?? "Unable to load invoice details." };
  }
  return { ok: true, invoice: res.data, error: null };
}

export async function updateInvoiceStatusAction(
  slug: string,
  invoiceId: number,
  status: "issued" | "void",
): Promise<{ ok: boolean; invoice: TenantInvoice | null; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, invoice: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<TenantInvoice>(`/invoices/${invoiceId}/status`, {
    method: "PATCH",
    token,
    body: { status },
  });

  if (!res.ok || !res.data) {
    return { ok: false, invoice: null, error: res.errorMessage ?? "Unable to update invoice status." };
  }

  revalidatePath(`/sites/${slug}/admin/invoices`);
  return { ok: true, invoice: res.data, error: null };
}
