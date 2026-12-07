"use client";

import { AlertCircle, CheckCircle2, CreditCard, Loader2, X } from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";
import { Combobox } from "@/components/ui/Combobox";
import { formatMoney, todayInTimeZone } from "@/lib/format";
import type { TenantInvoice } from "@/lib/invoices";
import { postInvoicePaymentAction } from "@/lib/payment-actions";
import { PAYMENT_METHOD_LABELS, type PaymentMethod, type TenantPayment } from "@/lib/payments";

const METHOD_ENTRIES: [PaymentMethod, string][] = [
  ["cash", "Cash"],
  ["gcash", "GCash"],
  ["bank_transfer", "Bank Transfer"],
  ["other", "Other Method"],
];
const METHOD_OPTIONS = METHOD_ENTRIES.map(([, label]) => label);
const LABEL_TO_METHOD = Object.fromEntries(METHOD_ENTRIES.map(([k, v]) => [v, k])) as Record<
  string,
  PaymentMethod
>;
const METHOD_TO_LABEL = Object.fromEntries(METHOD_ENTRIES) as Record<PaymentMethod, string>;

export interface PostPaymentModalProps {
  slug: string;
  currency: string;
  invoices: TenantInvoice[];
  initialInvoice?: TenantInvoice | null;
  onClose: () => void;
  onSuccess: (result: { payment: TenantPayment; invoice: TenantInvoice }) => void;
}

function generateIdempotencyKey(invoiceId: number): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `pay-${invoiceId}-${Date.now().toString(36)}-${rand}`;
}

export function PostPaymentModal({
  slug,
  currency,
  invoices,
  initialInvoice = null,
  onClose,
  onSuccess,
}: PostPaymentModalProps) {
  const baseId = useId();
  const [isPending, startTransition] = useTransition();

  const payableInvoices = invoices.filter(
    (inv) => (inv.status === "issued" || inv.status === "partially_paid") && inv.balance_due > 0,
  );
  const activeInitial =
    initialInvoice ?? payableInvoices[0] ?? null;

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number>(activeInitial?.id ?? 0);
  const selectedInvoice =
    (initialInvoice && initialInvoice.id === selectedInvoiceId ? initialInvoice : null) ??
    payableInvoices.find((inv) => inv.id === selectedInvoiceId) ??
    activeInitial;

  const todayIso = todayInTimeZone();
  const [paymentDate, setPaymentDate] = useState(todayIso);
  const [amount, setAmount] = useState<string>(
    selectedInvoice ? String(selectedInvoice.balance_due) : "",
  );
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [orNumber, setOrNumber] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    generateIdempotencyKey(activeInitial?.id ?? 0),
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const invoiceLabelMap = (() => {
    const labelToId: Record<string, number> = {};
    const idToLabel: Record<number, string> = {};
    const labels: string[] = [];
    for (const inv of payableInvoices) {
      const label = `${inv.invoice_number} — ${inv.customer_name ?? "Customer"} (Due: ${formatMoney(inv.balance_due, inv.currency || currency)})`;
      labelToId[label] = inv.id;
      idToLabel[inv.id] = label;
      labels.push(label);
    }
    return { labelToId, idToLabel, labels };
  })();

  function handleSelectInvoice(label: string) {
    const nextId = label ? (invoiceLabelMap.labelToId[label] ?? 0) : 0;
    setSelectedInvoiceId(nextId);
    const found = payableInvoices.find((i) => i.id === nextId);
    if (found) {
      setAmount(String(found.balance_due));
      setIdempotencyKey(generateIdempotencyKey(found.id));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!selectedInvoice) {
      setError("Select an open invoice with a remaining balance due.");
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFieldErrors({ amount: "Enter a payment amount greater than 0." });
      return;
    }

    startTransition(async () => {
      const res = await postInvoicePaymentAction(slug, {
        invoice_id: selectedInvoice.id,
        payment_date: paymentDate,
        amount: numericAmount,
        method,
        reference_number: referenceNumber.trim() || null,
        or_number: orNumber.trim() || null,
        idempotency_key: idempotencyKey.trim(),
        notes: notes.trim() || null,
      });

      if (res.ok && res.payment && res.invoice) {
        onSuccess({ payment: res.payment, invoice: res.invoice });
      } else {
        setFieldErrors(res.fieldErrors);
        setError(res.error ?? "Unable to post payment.");
      }
    });
  }

  const remainingAfter = selectedInvoice
    ? Math.max(0, Math.round((selectedInvoice.balance_due - (Number(amount) || 0)) * 100) / 100)
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${baseId}-title`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary text-on-primary">
              <CreditCard aria-hidden="true" className="size-4 text-accent" />
            </span>
            <div>
              <h2 id={`${baseId}-title`} className="title-2 font-semibold text-fg">
                Post Accounts Receivable Payment
              </h2>
              <p className="caption-5 text-fg-muted">
                Record partial or full payment and auto-update invoice AR balance.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg focus-visible:outline-2"
            aria-label="Close payment modal"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-danger/40 bg-danger/10 p-3.5 body-6 text-danger"
            >
              <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {initialInvoice ? (
            <div className="rounded-xl border border-border bg-surface-muted/50 p-4 body-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-fg">
                    {initialInvoice.invoice_number} &middot; {initialInvoice.customer_name}
                  </p>
                  <p className="caption-5 text-fg-muted">
                    Total Billed: {formatMoney(initialInvoice.total_amount, initialInvoice.currency || currency)} &middot; Paid:{" "}
                    {formatMoney(initialInvoice.amount_paid, initialInvoice.currency || currency)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="caption-5 text-fg-muted">Current Balance Due</p>
                  <p className="title-3 font-bold tabular-nums text-warning">
                    {formatMoney(initialInvoice.balance_due, initialInvoice.currency || currency)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <Combobox
                label="Open Bill / Invoice"
                allLabel="Select open invoice"
                options={invoiceLabelMap.labels}
                value={selectedInvoice ? (invoiceLabelMap.idToLabel[selectedInvoice.id] ?? "") : ""}
                onChange={handleSelectInvoice}
                placeholder="Search invoice or customer"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Combobox
                label="Payment Method"
                allLabel={METHOD_TO_LABEL.cash}
                options={METHOD_OPTIONS}
                value={METHOD_TO_LABEL[method]}
                onChange={(label) => setMethod(LABEL_TO_METHOD[label] ?? "cash")}
                placeholder="Filter payment method"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-payment-date`}
                className="mb-1.5 block title-4 text-fg"
              >
                Payment Date <span className="text-danger">*</span>
              </label>
              <input
                id={`${baseId}-payment-date`}
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg focus-visible:outline-2"
              />
              {fieldErrors.payment_date && (
                <p className="mt-1 caption-5 text-danger">{fieldErrors.payment_date}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor={`${baseId}-amount`} className="title-4 text-fg">
                  Payment Amount ({selectedInvoice?.currency || currency}){" "}
                  <span className="text-danger">*</span>
                </label>
                {selectedInvoice && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(selectedInvoice.balance_due))}
                    className="caption-5 font-semibold text-accent-strong hover:underline"
                  >
                    Pay Full ({formatMoney(selectedInvoice.balance_due, selectedInvoice.currency || currency)})
                  </button>
                )}
              </div>
              <input
                id={`${baseId}-amount`}
                type="number"
                step="0.01"
                min="0.01"
                max={selectedInvoice ? selectedInvoice.balance_due : undefined}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg tabular-nums focus-visible:outline-2"
              />
              {fieldErrors.amount && (
                <p className="mt-1 caption-5 text-danger">{fieldErrors.amount}</p>
              )}
            </div>

            <div>
              <label htmlFor={`${baseId}-or`} className="mb-1.5 block title-4 text-fg">
                OR / AR Number
              </label>
              <input
                id={`${baseId}-or`}
                type="text"
                value={orNumber}
                onChange={(e) => setOrNumber(e.target.value)}
                placeholder="e.g., OR-2026-0101"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg focus-visible:outline-2"
              />
              {fieldErrors.or_number && (
                <p className="mt-1 caption-5 text-danger">{fieldErrors.or_number}</p>
              )}
            </div>

            <div>
              <label htmlFor={`${baseId}-ref`} className="mb-1.5 block title-4 text-fg">
                Reference Number (GCash / Bank)
              </label>
              <input
                id={`${baseId}-ref`}
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g., GCASH-99887766 or BPI-FT"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg focus-visible:outline-2"
              />
              {fieldErrors.reference_number && (
                <p className="mt-1 caption-5 text-danger">{fieldErrors.reference_number}</p>
              )}
            </div>

            <div>
              <label htmlFor={`${baseId}-idem`} className="mb-1.5 block title-4 text-fg">
                Idempotency Key <span className="text-danger">*</span>
              </label>
              <input
                id={`${baseId}-idem`}
                type="text"
                required
                value={idempotencyKey}
                onChange={(e) => setIdempotencyKey(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface-muted px-3 py-2 body-4 font-mono text-fg focus-visible:outline-2"
              />
              {fieldErrors.idempotency_key && (
                <p className="mt-1 caption-5 text-danger">{fieldErrors.idempotency_key}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor={`${baseId}-notes`} className="mb-1.5 block title-4 text-fg">
              Payment Notes
            </label>
            <textarea
              id={`${baseId}-notes`}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Downpayment, check details, or collector remarks..."
              className="w-full rounded-lg border border-border-strong bg-surface p-3 body-3 text-fg focus-visible:outline-2"
            />
          </div>

          {selectedInvoice && (
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/50 px-4 py-3 body-6">
              <div className="flex items-center gap-2 text-fg-muted">
                <CheckCircle2 aria-hidden="true" className="size-4 text-accent-strong" />
                <span>Projected Balance After Posting ({PAYMENT_METHOD_LABELS[method]})</span>
              </div>
              <span className="font-bold tabular-nums text-fg">
                {formatMoney(remainingAfter, selectedInvoice.currency || currency)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-4 py-2.5 body-6 font-semibold text-fg hover:bg-surface-muted focus-visible:outline-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || !selectedInvoice}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 disabled:opacity-60"
            >
              {isPending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
              <span>Post Payment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
