"use client";

import {
  AlertCircle,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Smartphone,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { PostPaymentModal } from "@/components/PostPaymentModal";
import { Combobox } from "@/components/ui/Combobox";
import type { PaginationMeta } from "@/lib/crm";
import { formatDate, formatMoney } from "@/lib/format";
import type { TenantInvoice } from "@/lib/invoices";
import {
  PAYMENT_METHOD_LABELS,
  type PaymentFilters,
  type PaymentMethod,
  type PaymentSummary,
  type TenantPayment,
} from "@/lib/payments";

const METHOD_FILTER_ENTRIES: [PaymentMethod, string][] = [
  ["cash", "Cash"],
  ["gcash", "GCash"],
  ["bank_transfer", "Bank Transfer"],
  ["other", "Other Method"],
];
const METHOD_FILTER_OPTIONS = METHOD_FILTER_ENTRIES.map(([, label]) => label);
const LABEL_TO_METHOD = Object.fromEntries(
  METHOD_FILTER_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, PaymentMethod>;
const METHOD_TO_LABEL = Object.fromEntries(METHOD_FILTER_ENTRIES) as Record<PaymentMethod, string>;

export interface ArPaymentLedgerViewProps {
  slug: string;
  basePath: string;
  timezone: string;
  currency: string;
  payments: TenantPayment[];
  openInvoices: TenantInvoice[];
  meta: PaginationMeta;
  summary: PaymentSummary;
  filters: PaymentFilters;
  error: string | null;
}

export function ArPaymentLedgerView({
  slug,
  basePath,
  timezone,
  currency,
  payments,
  openInvoices,
  meta,
  summary,
  filters,
  error,
}: ArPaymentLedgerViewProps) {
  const router = useRouter();
  const baseId = useId();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const [postOpen, setPostOpen] = useState(false);

  const [query, setQuery] = useState(filters.q ?? "");
  const [methodFilter, setMethodFilter] = useState(filters.method ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function applyFilters(next: { q?: string; method?: string; page?: number }) {
    const qs = new URLSearchParams();
    const q = (next.q ?? query).trim();
    const m = next.method ?? methodFilter;
    const pg = next.page ?? 1;

    if (q) qs.set("q", q);
    if (m) qs.set("method", m);
    if (pg > 1) qs.set("page", String(pg));

    const str = qs.toString();
    startTransition(() => {
      router.push(str ? `${basePath}?${str}` : basePath);
    });
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function handleSearchChange(val: string) {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      applyFilters({ q: val, page: 1 });
    }, 300);
  }

  const payableInvoices = openInvoices.filter(
    (inv) => (inv.status === "issued" || inv.status === "partially_paid") && inv.balance_due > 0,
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Collection Summary KPI Cards */}
      <section aria-label="Payment collection summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Total Posted Collections</span>
            <Receipt aria-hidden="true" className="size-4 text-success" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-success">
            {formatMoney(summary.total_posted, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {summary.payment_count} posted {summary.payment_count === 1 ? "receipt" : "receipts"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Cash</span>
            <Banknote aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.cash_total, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Cash-on-hand receipts</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">GCash</span>
            <Smartphone aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.gcash_total, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">E-wallet transfers</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Bank Transfer</span>
            <Building2 aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.bank_transfer_total, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Direct bank deposits</p>
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-danger/40 bg-danger/10 text-danger"
              : "border-success/40 bg-success/10 text-success"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "error" ? (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-surface/40"
            aria-label="Dismiss notification"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}

      {/* Search, Method Filter & Post Payment Button */}
      <section
        aria-label="Filter payments"
        className="rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${baseId}-search`}
                className="mb-1.5 block title-4 text-fg"
              >
                Search Payments
              </label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
                />
                <input
                  id={`${baseId}-search`}
                  type="search"
                  value={query}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="OR #, reference #, invoice #, customer..."
                  className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-3 pl-9 body-3 text-fg placeholder:text-fg-subtle focus-visible:outline-2"
                />
              </div>
            </div>

            <Combobox
              label="Payment Method"
              allLabel="All Payment Methods"
              options={METHOD_FILTER_OPTIONS}
              value={methodFilter ? (METHOD_TO_LABEL[methodFilter as PaymentMethod] ?? "") : ""}
              onChange={(label) => {
                const next = label ? (LABEL_TO_METHOD[label] ?? "") : "";
                setMethodFilter(next);
                applyFilters({ method: next, page: 1 });
              }}
              placeholder="Filter payment method"
            />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPostOpen(true)}
              disabled={payableInvoices.length === 0}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              <Plus aria-hidden="true" className="size-4" />
              <span>Post AR Payment</span>
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/40 bg-surface p-8 text-center"
        >
          <AlertCircle aria-hidden="true" className="size-8 text-danger" />
          <p className="title-3 font-semibold text-fg">Unable to load AR payment ledger</p>
          <p className="body-6 text-fg-muted">{error}</p>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : payments.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface p-10 text-center">
          <CreditCard aria-hidden="true" className="size-8 text-accent-strong" />
          <p className="title-3 font-semibold text-fg">No AR payments posted yet</p>
          <p className="max-w-md body-6 text-fg-muted">
            Record partial or full customer payments (Cash, GCash, Bank Transfer) with OR/AR
            numbers and reference codes to automatically update invoice AR balances.
          </p>
          {payableInvoices.length > 0 && (
            <button
              type="button"
              onClick={() => setPostOpen(true)}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover"
            >
              <Plus aria-hidden="true" className="size-4" />
              <span>Post First Payment</span>
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm dark:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60 caption-1 text-fg-muted">
                  <th className="px-4 py-3">Payment Date</th>
                  <th className="px-4 py-3">Invoice &amp; Customer</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">OR / AR &amp; Reference #</th>
                  <th className="px-4 py-3 text-right">Amount Posted</th>
                  <th className="px-4 py-3 text-right">Invoice AR Remaining</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border body-6">
                {payments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3.5 align-top font-medium tabular-nums text-fg">
                      {formatDate(pay.payment_date, timezone)}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-fg">{pay.invoice_number}</p>
                      <p className="caption-5 text-fg-muted">
                        {pay.customer_name} ({pay.customer_code})
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-flex items-center rounded-full bg-surface-muted px-2.5 py-0.5 caption-5 font-semibold text-fg">
                        {PAYMENT_METHOD_LABELS[pay.method]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-fg">{pay.or_number || "No OR/AR #"}</p>
                      <p className="caption-5 text-fg-muted">
                        {pay.reference_number ? `Ref: ${pay.reference_number}` : "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-bold tabular-nums text-success">
                      {formatMoney(pay.amount, pay.currency || currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <span
                        className={`font-semibold tabular-nums ${
                          (pay.invoice_balance_due ?? 0) > 0 ? "text-warning" : "text-success"
                        }`}
                      >
                        {formatMoney(pay.invoice_balance_due ?? 0, pay.currency || currency)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.total_pages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 caption-5 text-fg-muted">
              <span>
                Page {meta.page} of {meta.total_pages} ({meta.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1 || isPending}
                  onClick={() => applyFilters({ page: meta.page - 1 })}
                  className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 py-1 font-medium text-fg disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.total_pages || isPending}
                  onClick={() => applyFilters({ page: meta.page + 1 })}
                  className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 py-1 font-medium text-fg disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {postOpen && (
        <PostPaymentModal
          slug={slug}
          currency={currency}
          invoices={payableInvoices}
          onClose={() => setPostOpen(false)}
          onSuccess={({ payment, invoice }) => {
            setPostOpen(false);
            setFeedback({
              type: "success",
              message: `Posted ${PAYMENT_METHOD_LABELS[payment.method]} payment of ${formatMoney(payment.amount, payment.currency || currency)} to ${invoice.invoice_number}. Remaining AR balance: ${formatMoney(invoice.balance_due, invoice.currency || currency)}.`,
            });
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
