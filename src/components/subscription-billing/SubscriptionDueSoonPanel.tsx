"use client";

import { AlertTriangle, BellRing, CalendarClock, CheckCircle2, Info, Loader2, Mail, MailWarning, RefreshCw, Send, X } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import {
  DUE_SOON_WINDOWS,
  remindedToday,
  type DueSoonInvoice,
  type SubscriptionDueSoonData,
} from "@/lib/super-admin/reminders";
import { sendDueSoonRemindersAction, sendSubscriptionReminderAction } from "@/lib/super-admin-actions";

export interface SubscriptionDueSoonPanelProps {
  data: SubscriptionDueSoonData | null;
  error: string | null;
  days: number;
  timeZone: string;
  onDaysChange: (days: number) => void;
  onFeedback: (type: "success" | "error", message: string) => void;
  /** Reload server data (after a send, or from the error state). */
  onRefresh: () => void;
  refreshing?: boolean;
}

const windowLabel = (d: number) => `Next ${d} days`;

function dueBadge(daysUntil: number): { label: string; className: string } {
  if (daysUntil <= 0) {
    return {
      label: "Due today",
      className: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-900",
    };
  }
  const label = daysUntil === 1 ? "Due tomorrow" : `In ${daysUntil} days`;
  if (daysUntil <= 3) {
    return {
      label,
      className: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900",
    };
  }
  return { label, className: "bg-surface-muted text-fg ring-border" };
}

/**
 * Subscription bills coming due, with one-click payment reminder emails to each business
 * (per bill, or for every bill not yet reminded today after a confirmation).
 */
export function SubscriptionDueSoonPanel({
  data,
  error,
  days,
  timeZone,
  onDaysChange,
  onFeedback,
  onRefresh,
  refreshing = false,
}: SubscriptionDueSoonPanelProps) {
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bulkSending, setBulkSending] = useState(false);

  const items = data?.items ?? [];
  const asOf = data?.as_of ?? null;
  const pending = items.filter((i) => i.recipient_emails.length > 0 && !remindedToday(i, asOf));

  async function sendOne(item: DueSoonInvoice) {
    setSendingId(item.id);
    const res = await sendSubscriptionReminderAction(item.id);
    setSendingId(null);
    if (res.ok && res.reminder) {
      const n = res.reminder.recipient_emails.length;
      onFeedback(
        "success",
        `Reminder for ${item.invoice_number} sent to ${n === 1 ? res.reminder.recipient_emails[0] : `${n} contacts`} at ${item.business_name}.`,
      );
    } else {
      onFeedback("error", res.error ?? `Could not send the reminder for ${item.invoice_number}.`);
    }
    onRefresh();
  }

  async function sendAll() {
    setBulkSending(true);
    const res = await sendDueSoonRemindersAction(days);
    setBulkSending(false);
    setConfirmOpen(false);
    if (!res.ok) {
      onFeedback("error", res.error ?? "Could not send reminders.");
    } else {
      const failures = res.results.filter((r) => r.outcome === "failed");
      const parts = [`${res.sent} reminder${res.sent === 1 ? "" : "s"} sent`];
      if (res.skipped > 0) parts.push(`${res.skipped} skipped`);
      if (res.failed > 0) {
        parts.push(`${res.failed} failed (${failures.map((f) => f.invoice_number ?? `#${f.invoice_id}`).join(", ")})`);
      }
      onFeedback(res.failed > 0 ? "error" : "success", `${parts.join(", ")}.`);
    }
    onRefresh();
  }

  return (
    <section
      aria-label="Subscription bills coming due"
      className="rounded-xl border border-border bg-surface shadow-sm dark:shadow-none"
    >
      <div className="flex flex-col gap-4 border-b border-border px-5 py-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="title-2 text-fg">Subscriptions Coming Due</h2>
          <p className="body-4 mt-0.5 text-fg-muted">
            Open bills due from today through the selected window. Reminders go to each shop&apos;s admins and contact email.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-48">
            <Combobox
              label="Due within"
              allLabel={windowLabel(days)}
              options={DUE_SOON_WINDOWS.map(windowLabel)}
              value={windowLabel(days)}
              onChange={(label) => {
                const n = DUE_SOON_WINDOWS.find((d) => windowLabel(d) === label);
                if (n && n !== days) onDaysChange(n);
              }}
              disabled={refreshing || bulkSending}
            />
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={pending.length === 0 || bulkSending || refreshing || data === null}
            className={buttonClasses("primary", "md", "disabled:cursor-not-allowed disabled:opacity-60")}
          >
            <BellRing aria-hidden="true" className="size-4" />
            Remind all not reminded today ({pending.length})
          </button>
        </div>
      </div>

      {data?.mail_driver === "log" ? (
        <div className="flex items-start gap-2 border-b border-border bg-accent-subtle/50 px-5 py-3 text-xs text-fg">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-strong" />
          <p>
            Development mail mode: reminders are saved as email files on the API server (<code>storage/mail</code>) instead of being
            delivered. Set <code>MAIL_DRIVER=smtp</code> on the API to send real emails.
          </p>
        </div>
      ) : null}
      {data?.mail_driver === "disabled" ? (
        <div className="flex items-start gap-2 border-b border-border bg-red-50 px-5 py-3 text-xs text-red-800 dark:bg-red-950/40 dark:text-red-300">
          <MailWarning aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>Email delivery is not configured on the API server, so reminders will fail until SMTP settings are added.</p>
        </div>
      ) : null}

      {error ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center" role="alert">
          <AlertTriangle aria-hidden="true" className="size-8 text-red-600 dark:text-red-400" />
          <div>
            <p className="title-3 text-fg">Could not load bills coming due</p>
            <p className="body-3 mt-1 text-fg-muted">{error}</p>
          </div>
          <button type="button" onClick={onRefresh} className={buttonClasses("secondary", "md")}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <CheckCircle2 aria-hidden="true" className="size-8 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="title-3 text-fg">No subscription bills due in the next {days} days</p>
            <p className="body-3 mt-1 text-fg-muted">Widen the window to look further ahead, or check the Unpaid Clients tab for overdue bills.</p>
          </div>
          {days < 30 ? (
            <button type="button" onClick={() => onDaysChange(30)} className={buttonClasses("secondary", "md")}>
              <CalendarClock aria-hidden="true" className="size-4" />
              Show next 30 days
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <p className="border-b border-border px-5 py-3 text-xs text-fg-muted">
            <strong className="text-fg">{data?.summary.invoice_count ?? items.length}</strong> bill(s) totalling{" "}
            <strong className="text-fg tabular-nums">{formatMoney(data?.summary.total_balance_due ?? 0, "PHP")}</strong> due by{" "}
            {data?.until ? formatDate(data.until, timeZone) : `the next ${days} days`} •{" "}
            <strong className="text-fg">{pending.length}</strong> still to remind today
            {data && data.summary.missing_email_count > 0 ? (
              <>
                {" "}• <strong className="text-red-700 dark:text-red-400">{data.summary.missing_email_count}</strong> without an email on file
              </>
            ) : null}
          </p>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-canvas/60 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                <tr>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Reminder Goes To</th>
                  <th className="px-4 py-3">Bill</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  <th className="px-4 py-3">Last Reminder</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-fg">{item.business_name}</p>
                      <p className="text-xs text-fg-muted">@{item.business_slug}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs">
                      <Recipients item={item} />
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs">
                      <p className="font-medium text-fg">{item.invoice_number}</p>
                      <p className="uppercase text-fg-muted">{item.plan_key}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs">
                      <DueCell item={item} timeZone={timeZone} />
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-semibold tabular-nums text-fg">
                      {formatMoney(item.balance_due, "PHP")}
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs">
                      <LastReminder item={item} timeZone={timeZone} />
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <SendButton item={item} asOf={asOf} sending={sendingId === item.id} disabled={sendingId !== null || bulkSending} onSend={sendOne} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="divide-y divide-border lg:hidden">
            {items.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-fg">{item.business_name}</p>
                    <p className="text-xs text-fg-muted">
                      {item.invoice_number} • <span className="uppercase">{item.plan_key}</span>
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums text-fg">{formatMoney(item.balance_due, "PHP")}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <DueCell item={item} timeZone={timeZone} />
                  <LastReminder item={item} timeZone={timeZone} />
                </div>
                <div className="text-xs">
                  <Recipients item={item} />
                </div>
                <SendButton item={item} asOf={asOf} sending={sendingId === item.id} disabled={sendingId !== null || bulkSending} onSend={sendOne} fullWidth />
              </li>
            ))}
          </ul>
        </>
      )}

      {confirmOpen ? (
        <ConfirmBulkDialog
          count={pending.length}
          days={days}
          sending={bulkSending}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={sendAll}
        />
      ) : null}
    </section>
  );
}

function Recipients({ item }: { item: DueSoonInvoice }) {
  if (item.recipient_emails.length === 0) {
    return (
      <p className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
        <MailWarning aria-hidden="true" className="size-3.5" />
        No email on file
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-0.5 text-fg-muted">
      {item.owner_name ? <p className="font-medium text-fg">{item.owner_name}</p> : null}
      {item.recipient_emails.map((email) => (
        <p key={email} className="break-all">{email}</p>
      ))}
    </div>
  );
}

function DueCell({ item, timeZone }: { item: DueSoonInvoice; timeZone: string }) {
  const badge = dueBadge(item.days_until_due);
  return (
    <div>
      <p className="text-fg">{formatDate(item.due_date, timeZone)}</p>
      <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 font-semibold ring-1 ${badge.className}`}>{badge.label}</span>
    </div>
  );
}

function LastReminder({ item, timeZone }: { item: DueSoonInvoice; timeZone: string }) {
  const failed = item.last_attempt_status === "failed";
  return (
    <div>
      {item.last_reminded_at ? (
        <>
          <p className="text-fg">{formatDateTime(item.last_reminded_at, timeZone)}</p>
          <p className="text-fg-muted">
            {item.reminder_count} reminder{item.reminder_count === 1 ? "" : "s"} sent
          </p>
        </>
      ) : (
        <p className="text-fg-muted">Not reminded yet</p>
      )}
      {failed ? (
        <p className="mt-1 font-medium text-red-700 dark:text-red-400" title={item.last_attempt_error ?? undefined}>
          Last attempt failed{item.last_attempt_at ? ` (${formatDateTime(item.last_attempt_at, timeZone)})` : ""}
        </p>
      ) : null}
    </div>
  );
}

function SendButton({
  item,
  asOf,
  sending,
  disabled,
  onSend,
  fullWidth = false,
}: {
  item: DueSoonInvoice;
  asOf: string | null;
  sending: boolean;
  disabled: boolean;
  onSend: (item: DueSoonInvoice) => void;
  fullWidth?: boolean;
}) {
  const noEmail = item.recipient_emails.length === 0;
  const already = remindedToday(item, asOf);
  return (
    <button
      type="button"
      onClick={() => onSend(item)}
      disabled={noEmail || disabled}
      aria-label={`${already ? "Send another reminder" : "Send reminder"} for ${item.invoice_number} to ${item.business_name}`}
      className={buttonClasses(already ? "secondary" : "accent", "sm", `${fullWidth ? "w-full" : ""} disabled:cursor-not-allowed disabled:opacity-60`)}
    >
      {sending ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : already ? <Mail aria-hidden="true" className="size-4" /> : <Send aria-hidden="true" className="size-4" />}
      {sending ? "Sending..." : already ? "Send again" : "Send reminder"}
    </button>
  );
}

function ConfirmBulkDialog({
  count,
  days,
  sending,
  onCancel,
  onConfirm,
}: {
  count: number;
  days: number;
  sending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, sending]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="remind-all-title"
      aria-describedby="remind-all-desc"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="remind-all-title" className="heading-4 text-fg">
            Send {count} payment reminder{count === 1 ? "" : "s"}?
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onCancel}
            disabled={sending}
            className="inline-flex size-11 items-center justify-center rounded-lg border border-border text-fg-muted hover:bg-surface-muted hover:text-fg"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <p id="remind-all-desc" className="body-3 mt-3 text-fg-muted">
          Each shop with a bill due in the next {days} days that has not been reminded today will get an email at its admin and
          contact addresses. Shops without an email on file are skipped. This sends real emails and cannot be undone.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={sending} className={buttonClasses("secondary", "md")}>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={sending} className={buttonClasses("primary", "md")}>
            {sending ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <BellRing aria-hidden="true" className="size-4" />}
            {sending ? "Sending..." : `Send ${count} reminder${count === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
