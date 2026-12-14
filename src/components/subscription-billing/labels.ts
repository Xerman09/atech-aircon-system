import type { SubscriptionPaymentMethod } from "@/lib/super-admin/billing";
import type { SubscriptionPlan } from "@/lib/super-admin/shared";

/** Label maps and helpers shared by the revenue view and its bill/payment modals. */

export const METHOD_LABELS: Record<SubscriptionPaymentMethod, string> = {
  gcash: "GCash",
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  card: "Card",
  other: "Other",
};

export const LABEL_TO_METHOD: Record<string, SubscriptionPaymentMethod> = {
  GCash: "gcash",
  "Bank Transfer": "bank_transfer",
  Cash: "cash",
  Card: "card",
  Other: "other",
};

export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  free: "Free Tier",
  starter: "Starter Tier",
  pro: "Pro Tier",
  studio: "Studio Tier",
  enterprise: "Enterprise Tier",
};

export const LABEL_TO_PLAN: Record<string, SubscriptionPlan> = {
  "Free Tier": "free",
  "Starter Tier": "starter",
  "Pro Tier": "pro",
  "Studio Tier": "studio",
  "Enterprise Tier": "enterprise",
};

/** A business the super admin can bill, with the label shown in the searchable picker. */
export interface BillableBusiness {
  id: number;
  name: string;
  slug: string;
  plan: SubscriptionPlan;
  label: string;
}

export function addDaysIso(baseDate: string, days: number): string {
  const dt = new Date(`${baseDate}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** One key per opened payment form, so a retried submit replays instead of double-posting. */
export function makeIdempotencyKey(invoiceId: number): string {
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function") {
    return `subpay-${invoiceId}-${globalThis.crypto.randomUUID()}`;
  }
  return `subpay-${invoiceId}-${Date.now()}`;
}
