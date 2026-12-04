"use client";

import { FilePlus2, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { todayInTimeZone } from "@/lib/format";
import type { SubscriptionInvoiceItem } from "@/lib/super-admin/billing";
import type { SubscriptionPlan } from "@/lib/super-admin/shared";
import { createSubscriptionInvoiceAction } from "@/lib/super-admin-actions";
import { addDaysIso, LABEL_TO_PLAN, PLAN_LABELS, type BillableBusiness } from "./labels";

export interface SubscriptionBillModalProps {
  businesses: BillableBusiness[];
  /** Monthly price per plan, used to prefill the fee. */
  planPrices: Record<SubscriptionPlan, number>;
  timeZone: string;
  /** Business to preselect (e.g. from an unpaid-customer row); defaults to the first business. */
  preselectBusinessId?: number;
  onClose: () => void;
  onIssued: (invoice: SubscriptionInvoiceItem, businessName: string) => void;
}

function suggestedFee(prices: Record<SubscriptionPlan, number>, plan: SubscriptionPlan): string {
  const price = prices[plan];
  return (price > 0 ? price : 999).toFixed(2);
}

/**
 * "Issue Subscription Bill" dialog. Mount it to open it: the form state starts fresh on every mount,
 * prefilled from the preselected business's plan price.
 */
export function SubscriptionBillModal({
  businesses,
  planPrices,
  timeZone,
  preselectBusinessId,
  onClose,
  onIssued,
}: SubscriptionBillModalProps) {
  const [initial] = useState(() => {
    const today = todayInTimeZone(timeZone);
    const chosen = businesses.find((b) => b.id === preselectBusinessId) ?? businesses[0] ?? null;
    const plan: SubscriptionPlan = chosen?.plan ?? "starter";
    return { today, chosen, plan };
  });
  const [businessLabel, setBusinessLabel] = useState(initial.chosen?.label ?? "");
  const [planLabel, setPlanLabel] = useState(PLAN_LABELS[initial.plan]);
  const [periodStart, setPeriodStart] = useState(initial.today);
  const [periodEnd, setPeriodEnd] = useState(() => addDaysIso(initial.today, 30));
  const [issueDate, setIssueDate] = useState(initial.today);
  const [dueDate, setDueDate] = useState(() => addDaysIso(initial.today, 7));
  const [amount, setAmount] = useState(() => suggestedFee(planPrices, initial.plan));
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const biz = businesses.find((b) => b.label === businessLabel);
    if (!biz) {
      setError("Select a registered aircon business first.");
      return;
    }
    const planKey = LABEL_TO_PLAN[planLabel] ?? "starter";
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a fee amount greater than 0.00 PHP.");
      return;
    }

    setSubmitting(true);
    const res = await createSubscriptionInvoiceAction({
      business_id: biz.id,
      plan_key: planKey,
      billing_period_start: periodStart,
      billing_period_end: periodEnd,
      issue_date: issueDate,
      due_date: dueDate,
      amount_due: numericAmount,
      notes: notes.trim() || undefined,
    });
    setSubmitting(false);

    if (!res.ok || !res.invoice) {
      setError(res.error ?? "Unable to issue subscription invoice.");
      return;
    }
    onIssued(res.invoice, biz.name);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-bill-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="issue-bill-title" className="heading-4 text-fg">
              Issue Subscription Bill
            </h2>
            <p className="body-4 mt-1 text-fg-muted">
              Create a recurring SaaS fee invoice for a registered aircon shop.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close issue bill dialog"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-border text-fg-muted hover:bg-surface-muted hover:text-fg"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          ) : null}

          <Combobox
            label="Client Business"
            allLabel="Select client business"
            options={businesses.map((b) => b.label)}
            value={businessLabel}
            onChange={(label) => {
              setBusinessLabel(label);
              const found = businesses.find((b) => b.label === label);
              if (found) {
                setPlanLabel(PLAN_LABELS[found.plan]);
                setAmount(suggestedFee(planPrices, found.plan));
              }
            }}
          />

          <Combobox
            label="Subscription Tier"
            allLabel="Select tier"
            options={Object.values(PLAN_LABELS)}
            value={planLabel}
            onChange={(label) => {
              if (!label) return;
              setPlanLabel(label);
              const pk = LABEL_TO_PLAN[label] ?? "starter";
              const pVal = planPrices[pk];
              if (pVal > 0) setAmount(pVal.toFixed(2));
            }}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bill-period-start" className="title-4 text-fg">
                Period Start
              </label>
              <input
                id="bill-period-start"
                type="date"
                required
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bill-period-end" className="title-4 text-fg">
                Period End
              </label>
              <input
                id="bill-period-end"
                type="date"
                required
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bill-issue-date" className="title-4 text-fg">
                Issue Date
              </label>
              <input
                id="bill-issue-date"
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bill-due-date" className="title-4 text-fg">
                Due Date
              </label>
              <input
                id="bill-due-date"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bill-amount" className="title-4 text-fg">
              Fee Amount (PHP)
            </label>
            <input
              id="bill-amount"
              type="number"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bill-notes" className="title-4 text-fg">
              Notes (optional)
            </label>
            <input
              id="bill-notes"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Monthly SaaS fee billing"
              className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
            />
          </div>

          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onClose} className={buttonClasses("secondary", "md")}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={buttonClasses("primary", "md")}>
              {submitting ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <FilePlus2 aria-hidden="true" className="size-4" />
              )}
              Issue Invoice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
