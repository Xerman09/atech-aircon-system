"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import type { SubscriptionInvoiceItem, SubscriptionPaymentItem, SubscriptionPaymentMethod } from "@/lib/super-admin/billing";
import type { SuperAdminBusiness } from "@/lib/super-admin/businesses";
import type { PlanDefinition } from "@/lib/super-admin/plans";
import type { BulkReminderResultItem, SubscriptionReminderLog } from "@/lib/super-admin/reminders";
import type { BusinessStatus, SubscriptionPlan, SubscriptionStatus } from "@/lib/super-admin/shared";

export interface MutationResult {
  ok: boolean;
  business: SuperAdminBusiness | null;
  error: string | null;
}

export async function updateBusinessStatusAction(input: {
  businessId: number;
  status: BusinessStatus;
  reason?: string;
}): Promise<MutationResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, business: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<SuperAdminBusiness>(
    `/super-admin/businesses/${input.businessId}/status`,
    {
      method: "PATCH",
      token,
      body: {
        status: input.status,
        reason: input.reason?.trim() || null,
      },
    },
  );

  if (!res.ok || !res.data) {
    return { ok: false, business: null, error: res.errorMessage ?? "Failed to update business status." };
  }

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/businesses");
  revalidatePath("/super-admin/subscriptions");
  return { ok: true, business: res.data, error: null };
}

export async function updateBusinessSubscriptionAction(input: {
  businessId: number;
  subscription_plan: SubscriptionPlan;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: string | null;
}): Promise<MutationResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, business: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<SuperAdminBusiness>(
    `/super-admin/businesses/${input.businessId}/subscription`,
    {
      method: "PATCH",
      token,
      body: {
        subscription_plan: input.subscription_plan,
        subscription_status: input.subscription_status,
        subscription_expires_at: input.subscription_expires_at || null,
      },
    },
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      business: null,
      error: res.errorMessage ?? "Failed to update subscription.",
    };
  }

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/businesses");
  revalidatePath("/super-admin/subscriptions");
  revalidatePath("/super-admin/plans");
  return { ok: true, business: res.data, error: null };
}

export interface PlanMutationResult {
  ok: boolean;
  plan: PlanDefinition | null;
  error: string | null;
}

export async function updatePlanDefinitionAction(input: {
  planKey: SubscriptionPlan;
  name?: string;
  tagline?: string;
  monthly_price_php?: number | null;
  max_users?: number | null;
  allow_custom_branding?: boolean;
  allow_subdomain?: boolean;
  modules?: Record<string, boolean>;
}): Promise<PlanMutationResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, plan: null, error: "Session expired. Please sign in again." };
  }

  const body: Record<string, unknown> = {};
  if (input.name !== undefined) body.name = input.name;
  if (input.tagline !== undefined) body.tagline = input.tagline;
  if (input.monthly_price_php !== undefined) body.monthly_price_php = input.monthly_price_php;
  if (input.max_users !== undefined) body.max_users = input.max_users;
  if (input.allow_custom_branding !== undefined) body.allow_custom_branding = input.allow_custom_branding;
  if (input.allow_subdomain !== undefined) body.allow_subdomain = input.allow_subdomain;
  if (input.modules !== undefined) body.modules = input.modules;

  const res = await apiFetch<PlanDefinition>(`/super-admin/plans/${input.planKey}`, {
    method: "PATCH",
    token,
    body,
  });

  if (!res.ok || !res.data) {
    return { ok: false, plan: null, error: res.errorMessage ?? "Failed to update plan definition." };
  }

  revalidatePath("/super-admin/plans");
  revalidatePath("/super-admin/subscriptions");
  revalidatePath("/super-admin");
  return { ok: true, plan: res.data, error: null };
}

export interface CreateSubscriptionInvoiceResult {
  ok: boolean;
  invoice: SubscriptionInvoiceItem | null;
  error: string | null;
}

export async function createSubscriptionInvoiceAction(input: {
  business_id: number;
  plan_key: SubscriptionPlan;
  billing_period_start: string;
  billing_period_end: string;
  issue_date: string;
  due_date: string;
  amount_due: number;
  notes?: string;
}): Promise<CreateSubscriptionInvoiceResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, invoice: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<SubscriptionInvoiceItem>("/super-admin/subscription-invoices", {
    method: "POST",
    token,
    body: {
      business_id: input.business_id,
      plan_key: input.plan_key,
      billing_period_start: input.billing_period_start,
      billing_period_end: input.billing_period_end,
      issue_date: input.issue_date,
      due_date: input.due_date,
      amount_due: input.amount_due,
      ...(input.notes ? { notes: input.notes } : {}),
    },
  });

  if (!res.ok || !res.data) {
    return { ok: false, invoice: null, error: res.errorMessage ?? "Unable to issue subscription invoice." };
  }

  revalidatePath("/super-admin/revenue");
  revalidatePath("/super-admin/subscriptions");
  revalidatePath("/super-admin/businesses");
  revalidatePath("/super-admin");
  return { ok: true, invoice: res.data, error: null };
}

export interface PostSubscriptionPaymentResult {
  ok: boolean;
  payment: SubscriptionPaymentItem | null;
  invoice_status: string | null;
  balance_due: number | null;
  error: string | null;
}

export async function postSubscriptionPaymentAction(input: {
  invoice_id: number;
  payment_date: string;
  amount: number;
  method: SubscriptionPaymentMethod;
  reference_number?: string;
  or_number?: string;
  notes?: string;
  idempotency_key: string;
}): Promise<PostSubscriptionPaymentResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, payment: null, invoice_status: null, balance_due: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<{
    payment: SubscriptionPaymentItem;
    invoice_status: string;
    balance_due: number;
  }>(`/super-admin/subscription-invoices/${input.invoice_id}/payments`, {
    method: "POST",
    token,
    body: {
      payment_date: input.payment_date,
      amount: input.amount,
      method: input.method,
      idempotency_key: input.idempotency_key,
      ...(input.reference_number ? { reference_number: input.reference_number } : {}),
      ...(input.or_number ? { or_number: input.or_number } : {}),
      ...(input.notes ? { notes: input.notes } : {}),
    },
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      payment: null,
      invoice_status: null,
      balance_due: null,
      error: res.errorMessage ?? "Unable to record subscription fee payment.",
    };
  }

  revalidatePath("/super-admin/revenue");
  revalidatePath("/super-admin/subscriptions");
  revalidatePath("/super-admin/businesses");
  revalidatePath("/super-admin");
  return {
    ok: true,
    payment: res.data.payment,
    invoice_status: res.data.invoice_status,
    balance_due: res.data.balance_due,
    error: null,
  };
}

function revalidateBillingPages() {
  revalidatePath("/super-admin/revenue");
  revalidatePath("/super-admin");
}

export interface SendSubscriptionReminderResult {
  ok: boolean;
  reminder: SubscriptionReminderLog | null;
  /** API error code, e.g. reminder_recently_sent, no_recipient_email, mail_delivery_failed */
  code: string | null;
  error: string | null;
}

/** Emails a payment reminder for one subscription bill to the business's admins and contact email. */
export async function sendSubscriptionReminderAction(invoiceId: number): Promise<SendSubscriptionReminderResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, reminder: null, code: "unauthenticated", error: "Session expired. Please sign in again." };
  }
  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    return { ok: false, reminder: null, code: "invalid", error: "Invalid subscription bill." };
  }

  const res = await apiFetch<{ reminder: SubscriptionReminderLog }>(`/super-admin/subscription-invoices/${invoiceId}/reminders`, {
    method: "POST",
    token,
    body: {},
  });
  // A failed delivery is still logged by the API, so refresh either way.
  revalidateBillingPages();
  if (!res.ok || !res.data) {
    return { ok: false, reminder: null, code: res.errorCode, error: res.errorMessage ?? "Unable to send the reminder." };
  }
  return { ok: true, reminder: res.data.reminder, code: null, error: null };
}

export interface SendDueSoonRemindersResult {
  ok: boolean;
  sent: number;
  failed: number;
  skipped: number;
  results: BulkReminderResultItem[];
  error: string | null;
}

/** Reminds every bill due within `days` that has not had a reminder today. */
export async function sendDueSoonRemindersAction(days: number): Promise<SendDueSoonRemindersResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  const empty = { sent: 0, failed: 0, skipped: 0, results: [] };
  if (!token) {
    return { ok: false, ...empty, error: "Session expired. Please sign in again." };
  }
  if (!Number.isInteger(days) || days < 1 || days > 60) {
    return { ok: false, ...empty, error: "Choose a window between 1 and 60 days." };
  }

  const res = await apiFetch<{ sent: number; failed: number; skipped: number; results: BulkReminderResultItem[] }>(
    "/super-admin/subscription-reminders/send-due-soon",
    { method: "POST", token, body: { days } },
  );
  revalidateBillingPages();
  if (!res.ok || !res.data) {
    return { ok: false, ...empty, error: res.errorMessage ?? "Unable to send reminders." };
  }
  return { ok: true, ...res.data, error: null };
}
