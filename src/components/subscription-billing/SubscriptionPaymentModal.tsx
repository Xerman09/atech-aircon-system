"use client";

import { Banknote, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { formatMoney, todayInTimeZone } from "@/lib/format";
import type { SubscriptionInvoiceItem, SubscriptionPaymentItem } from "@/lib/super-admin/billing";
import { postSubscriptionPaymentAction } from "@/lib/super-admin-actions";
import { LABEL_TO_METHOD, makeIdempotencyKey, METHOD_LABELS } from "./labels";

export interface SubscriptionPaymentModalProps {
  invoice: SubscriptionInvoiceItem;
  timeZone: string;
  onClose: () => void;
  onPosted: (payment: SubscriptionPaymentItem) => void;
}

/**
 * "Record Subscription Payment" dialog for one subscription invoice. Mount it to open it; the
 * Idempotency-Key is fixed for the life of the dialog, so retrying a submit cannot double-post.
 */
export function SubscriptionPaymentModal({ invoice, timeZone, onClose, onPosted }: SubscriptionPaymentModalProps) {
  const [payDate, setPayDate] = useState(() => todayInTimeZone(timeZone));
  const [amount, setAmount] = useState(() => invoice.balance_due.toFixed(2));
  const [methodLabel, setMethodLabel] = useState("GCash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [orNumber, setOrNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [idempotencyKey] = useState(() => makeIdempotencyKey(invoice.id));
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

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid payment amount greater than 0.00.");
      return;
    }
    if (numericAmount - invoice.balance_due > 0.009) {
      setError(`Amount cannot exceed remaining balance (${formatMoney(invoice.balance_due, "PHP")}).`);
      return;
    }

    setSubmitting(true);
    const res = await postSubscriptionPaymentAction({
      invoice_id: invoice.id,
      payment_date: payDate,
      amount: numericAmount,
      method: LABEL_TO_METHOD[methodLabel] ?? "gcash",
      reference_number: referenceNumber.trim() || undefined,
      or_number: orNumber.trim() || undefined,
      notes: notes.trim() || undefined,
      idempotency_key: idempotencyKey,
    });
    setSubmitting(false);

    if (!res.ok || !res.payment) {
      setError(res.error ?? "Unable to record payment.");
      return;
    }
    onPosted(res.payment);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-pay-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="record-pay-title" className="heading-4 text-fg">
              Record Subscription Payment
            </h2>
            <p className="body-4 mt-1 text-fg-muted">
              {invoice.invoice_number} • {invoice.business_name} (Remaining balance:{" "}
              <strong className="text-fg">{formatMoney(invoice.balance_due, "PHP")}</strong>)
            </p>
          </div>
          <button
            type="button"
            aria-label="Close record payment dialog"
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

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pay-date" className="title-4 text-fg">
                Payment Date
              </label>
              <input
                id="pay-date"
                type="date"
                required
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pay-amount" className="title-4 text-fg">
                Collected Amount (PHP)
              </label>
              <input
                id="pay-amount"
                type="number"
                min="0.01"
                max={invoice.balance_due}
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
              />
            </div>
          </div>

          <Combobox
            label="Payment Method"
            allLabel="Choose method"
            options={Object.values(METHOD_LABELS)}
            value={methodLabel}
            onChange={(label) => {
              if (label) setMethodLabel(label);
            }}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pay-ref" className="title-4 text-fg">
                Reference Number
              </label>
              <input
                id="pay-ref"
                type="text"
                maxLength={100}
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="GCash / Bank ref"
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pay-or" className="title-4 text-fg">
                OR / Receipt Number
              </label>
              <input
                id="pay-or"
                type="text"
                maxLength={60}
                value={orNumber}
                onChange={(e) => setOrNumber(e.target.value)}
                placeholder="OR-0001"
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pay-notes" className="title-4 text-fg">
              Notes (optional)
            </label>
            <input
              id="pay-notes"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Settled via GCash"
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
                <Banknote aria-hidden="true" className="size-4" />
              )}
              Post Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
