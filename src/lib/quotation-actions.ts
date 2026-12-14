"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import {
  fetchTenantQuotations,
  type QuotationServiceRate,
  type QuotationStatus,
  type QuotationType,
  type TenantQuotation,
} from "@/lib/quotations";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

export async function loadCustomerQuotationsAction(
  slug: string,
  customerId: number,
): Promise<{ ok: boolean; quotations: TenantQuotation[]; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, quotations: [], error: "Session expired. Please sign in again." };
  }

  const res = await fetchTenantQuotations(token, { customer_id: customerId, per_page: 50 });
  if (res.error) {
    return { ok: false, quotations: [], error: res.error };
  }
  return { ok: true, quotations: res.items, error: null };
}

export interface SaveQuotationInput {
  id?: number;
  customer_id: number | null;
  quote_date: string;
  valid_until: string | null;
  status?: QuotationStatus;
  quotation_type?: QuotationType;
  client_name: string;
  client_address: string | null;
  subject: string;
  intro_text: string | null;
  rate_section_title: string;
  items: { description: string; quantity: number; unit_price: number }[];
  service_rates: QuotationServiceRate[];
  inclusions: string[];
  terms: string[];
  signatory_name: string | null;
  signatory_title: string | null;
}

export async function saveQuotationAction(
  slug: string,
  input: SaveQuotationInput,
): Promise<{
  ok: boolean;
  quotation: TenantQuotation | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, quotation: null, error: "Session expired. Please sign in again.", fieldErrors: {} };
  }

  const { id, ...body } = input;
  const res = await apiFetch<TenantQuotation>(id ? `/quotations/${id}` : "/quotations", {
    method: id ? "PATCH" : "POST",
    token,
    body,
  });

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      quotation: null,
      error: res.errorMessage ?? "Unable to save quotation.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}/admin/quotations`);
  return { ok: true, quotation: res.data, error: null, fieldErrors: {} };
}

export async function updateQuotationStatusAction(
  slug: string,
  id: number,
  status: QuotationStatus,
): Promise<{ ok: boolean; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<TenantQuotation>(`/quotations/${id}`, {
    method: "PATCH",
    token,
    body: { status },
  });
  if (!res.ok) {
    return { ok: false, error: res.errorMessage ?? "Unable to update quotation status." };
  }

  revalidatePath(`/sites/${slug}/admin/quotations`);
  return { ok: true, error: null };
}

export async function convertQuotationToInvoiceAction(
  slug: string,
  id: number,
): Promise<{ ok: boolean; invoiceId: number | null; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, invoiceId: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<{ quotation: TenantQuotation; invoice_id: number }>(
    `/quotations/${id}/convert`,
    { method: "POST", token, body: {} },
  );
  if (!res.ok || !res.data) {
    return { ok: false, invoiceId: null, error: res.errorMessage ?? "Unable to convert quotation to invoice." };
  }

  revalidatePath(`/sites/${slug}/admin/quotations`);
  revalidatePath(`/sites/${slug}/admin/invoices`);
  return { ok: true, invoiceId: res.data.invoice_id, error: null };
}

export async function deleteQuotationAction(
  slug: string,
  id: number,
): Promise<{ ok: boolean; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<{ id: number; deleted: boolean }>(`/quotations/${id}`, {
    method: "DELETE",
    token,
  });
  if (!res.ok) {
    return { ok: false, error: res.errorMessage ?? "Unable to delete quotation." };
  }

  revalidatePath(`/sites/${slug}/admin/quotations`);
  return { ok: true, error: null };
}

export async function uploadQuotationAttachmentAction(
  slug: string,
  quotationId: number,
  formData: FormData,
): Promise<{ ok: boolean; quotation: TenantQuotation | null; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, quotation: null, error: "Session expired. Please sign in again." };
  }

  const headers = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    headers.set("X-BFF-Secret", secret);
  }

  try {
    const res = await fetch(`${getServerApiUrl()}/quotations/${quotationId}/attachments`, {
      method: "POST",
      headers,
      body: formData,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: TenantQuotation;
      error?: { message?: string; details?: { fields?: Record<string, string> } };
    } | null;

    if (res.ok && json?.success && json.data) {
      revalidatePath(`/sites/${slug}/admin/quotations`);
      return { ok: true, quotation: json.data, error: null };
    }
    return {
      ok: false,
      quotation: null,
      error: json?.error?.details?.fields?.photo ?? json?.error?.message ?? "Unable to upload photo.",
    };
  } catch {
    return { ok: false, quotation: null, error: "Unable to reach the server right now." };
  }
}

export async function deleteQuotationAttachmentAction(
  slug: string,
  quotationId: number,
  filename: string,
): Promise<{ ok: boolean; quotation: TenantQuotation | null; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, quotation: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<TenantQuotation>(
    `/quotations/${quotationId}/attachments/${encodeURIComponent(filename)}`,
    { method: "DELETE", token },
  );
  if (!res.ok || !res.data) {
    return { ok: false, quotation: null, error: res.errorMessage ?? "Unable to remove photo." };
  }
  revalidatePath(`/sites/${slug}/admin/quotations`);
  return { ok: true, quotation: res.data, error: null };
}
