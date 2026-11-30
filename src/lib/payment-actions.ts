"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import type { TenantInvoice } from "@/lib/invoices";
import type { PaymentMethod, TenantPayment } from "@/lib/payments";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

export interface PostPaymentInput {
  invoice_id: number;
  payment_date: string;
  amount: number;
  method: PaymentMethod;
  reference_number: string | null;
  or_number: string | null;
  idempotency_key: string;
  notes: string | null;
}

export async function postInvoicePaymentAction(
  slug: string,
  input: PostPaymentInput,
): Promise<{
  ok: boolean;
  payment: TenantPayment | null;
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
      payment: null,
      invoice: null,
      error: "Session expired. Please sign in again.",
      fieldErrors: {},
    };
  }

  const res = await apiFetch<{ payment: TenantPayment; invoice: TenantInvoice }>(
    `/invoices/${input.invoice_id}/payments`,
    {
      method: "POST",
      token,
      headers: {
        "Idempotency-Key": input.idempotency_key,
      },
      body: {
        payment_date: input.payment_date,
        amount: input.amount,
        method: input.method,
        reference_number: input.reference_number,
        or_number: input.or_number,
        idempotency_key: input.idempotency_key,
        notes: input.notes,
      },
    },
  );

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      payment: null,
      invoice: null,
      error: res.errorMessage ?? "Unable to post payment.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}/admin/invoices`);
  revalidatePath(`/sites/${slug}/admin/payments`);
  return {
    ok: true,
    payment: res.data.payment,
    invoice: res.data.invoice,
    error: null,
    fieldErrors: {},
  };
}
