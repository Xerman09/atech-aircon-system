import type { SubscriptionInvoiceStatus } from "./billing";
import { apiFetchWithMeta, type SubscriptionPlan } from "./shared";

export type ReminderAttemptStatus = "sent" | "failed";
export type ReminderKind = "due_soon" | "due_today" | "overdue";
/** "smtp" sends real email, "log" saves .eml files on the API server (dev), "disabled" means email is not configured. */
export type MailDriver = "smtp" | "log" | "disabled";

export const DUE_SOON_WINDOWS = [3, 7, 14, 30] as const;
export const DEFAULT_DUE_SOON_DAYS = 7;

export interface DueSoonInvoice {
  id: number;
  business_id: number;
  business_name: string;
  business_slug: string;
  subscription_status: string;
  invoice_number: string;
  plan_key: SubscriptionPlan;
  billing_period_start: string;
  billing_period_end: string;
  issue_date: string;
  due_date: string;
  days_until_due: number;
  amount_due: number;
  amount_paid: number;
  balance_due: number;
  status: SubscriptionInvoiceStatus;
  owner_name: string | null;
  recipient_emails: string[];
  reminder_count: number;
  last_reminded_at: string | null;
  last_attempt_status: ReminderAttemptStatus | null;
  last_attempt_error: string | null;
  last_attempt_at: string | null;
}

export interface DueSoonSummary {
  invoice_count: number;
  total_balance_due: number;
  not_reminded_today: number;
  missing_email_count: number;
}

export interface SubscriptionDueSoonData {
  items: DueSoonInvoice[];
  summary: DueSoonSummary;
  days: number;
  as_of: string | null;
  until: string | null;
  mail_driver: MailDriver;
}

export interface SubscriptionReminderLog {
  id: number;
  subscription_invoice_id: number;
  kind: ReminderKind;
  trigger: "manual" | "scheduled";
  status: ReminderAttemptStatus;
  recipient_emails: string[];
  error_message: string | null;
  sent_at: string;
}

export interface BulkReminderResultItem {
  invoice_id: number;
  invoice_number: string | null;
  business_name: string | null;
  outcome: "sent" | "failed" | "skipped";
  reason: string | null;
}

/** Accepts only the windows the UI offers; anything else falls back to 7 days. */
export function parseDueSoonDays(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? "", 10);
  return (DUE_SOON_WINDOWS as readonly number[]).includes(n) ? n : DEFAULT_DUE_SOON_DAYS;
}

/** True when the invoice already had a successful reminder on the API's current day (Asia/Manila). */
export function remindedToday(item: Pick<DueSoonInvoice, "last_reminded_at">, asOf: string | null): boolean {
  return Boolean(asOf && item.last_reminded_at && item.last_reminded_at.slice(0, 10) === asOf);
}

const SKIP_REASON_LABELS: Record<string, string> = {
  already_sent_today: "already reminded today",
  recently_sent: "reminded a few minutes ago",
  no_recipient: "no email on file",
  settled: "already paid",
  not_found: "bill not found",
};

export function describeSkipReason(reason: string | null): string {
  if (!reason) return "skipped";
  return SKIP_REASON_LABELS[reason] ?? "skipped";
}

export async function fetchSubscriptionDueSoon(
  token: string,
  days: number = DEFAULT_DUE_SOON_DAYS,
): Promise<{ data: SubscriptionDueSoonData | null; error: string | null }> {
  const res = await apiFetchWithMeta<{ items: DueSoonInvoice[]; summary: DueSoonSummary }>(
    `/super-admin/subscription-reminders/due-soon?days=${encodeURIComponent(String(days))}`,
    token,
  );
  if (!res.ok || !res.data) {
    return { data: null, error: res.errorMessage ?? "Unable to load subscriptions coming due." };
  }
  const meta = res.meta ?? {};
  const driver = meta.mail_driver;
  return {
    data: {
      items: res.data.items,
      summary: res.data.summary,
      days: Number(meta.days ?? days),
      as_of: typeof meta.as_of === "string" ? meta.as_of : null,
      until: typeof meta.until === "string" ? meta.until : null,
      mail_driver: driver === "smtp" || driver === "log" ? driver : "disabled",
    },
    error: null,
  };
}
