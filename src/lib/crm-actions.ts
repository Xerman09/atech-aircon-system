"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import type { CustomerType, InquiryStatus, TenantCustomer, TenantInquiry } from "@/lib/crm";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

export async function updateInquiryStatusAction(
  slug: string,
  inquiryId: number,
  status: Exclude<InquiryStatus, "converted">,
): Promise<{ ok: boolean; inquiry: TenantInquiry | null; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, inquiry: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<TenantInquiry>(`/inquiries/${inquiryId}/status`, {
    method: "PATCH",
    token,
    body: { status },
  });

  if (!res.ok || !res.data) {
    return { ok: false, inquiry: null, error: res.errorMessage ?? "Unable to update inquiry status." };
  }

  revalidatePath(`/sites/${slug}/admin/inquiries`);
  return { ok: true, inquiry: res.data, error: null };
}

export async function convertInquiryToCustomerAction(
  slug: string,
  inquiryId: number,
): Promise<{
  ok: boolean;
  inquiry: TenantInquiry | null;
  customer: TenantCustomer | null;
  error: string | null;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, inquiry: null, customer: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<{ inquiry: TenantInquiry; customer: TenantCustomer }>(
    `/inquiries/${inquiryId}/convert`,
    {
      method: "POST",
      token,
    },
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      inquiry: null,
      customer: null,
      error: res.errorMessage ?? "Unable to convert inquiry to customer.",
    };
  }

  revalidatePath(`/sites/${slug}/admin/inquiries`);
  revalidatePath(`/sites/${slug}/admin/customers`);
  return {
    ok: true,
    inquiry: res.data.inquiry,
    customer: res.data.customer,
    error: null,
  };
}

export interface SaveCustomerInput {
  id?: number;
  customer_type?: CustomerType;
  company_name?: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  address_line: string | null;
  barangay: string | null;
  city: string | null;
  province: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  payment_terms?: string | null;
}

export async function saveCustomerAction(
  slug: string,
  input: SaveCustomerInput,
): Promise<{
  ok: boolean;
  customer: TenantCustomer | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, customer: null, error: "Session expired. Please sign in again.", fieldErrors: {} };
  }

  const path = input.id ? `/customers/${input.id}` : "/customers";
  const method = input.id ? "PATCH" : "POST";

  const res = await apiFetch<TenantCustomer>(path, {
    method,
    token,
    body: {
      customer_type: input.customer_type ?? "person",
      company_name: input.company_name ?? null,
      full_name: input.full_name,
      phone: input.phone,
      email: input.email,
      address_line: input.address_line,
      barangay: input.barangay,
      city: input.city,
      province: input.province,
      latitude: input.latitude,
      longitude: input.longitude,
      notes: input.notes,
      payment_terms: input.payment_terms ?? null,
    },
  });

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      customer: null,
      error: res.errorMessage ?? "Unable to save customer.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}/admin/customers`);
  return { ok: true, customer: res.data, error: null, fieldErrors: {} };
}
