"use client";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Combobox } from "@/components/ui/Combobox";
import { formatDate, formatMoney, todayInTimeZone } from "@/lib/format";
import {
  AR_BRACKET_LABELS,
  type ArAgingBracket,
  type ArAgingReportData,
} from "@/lib/reports";

const BRACKET_ENTRIES: [ArAgingBracket, string][] = [
  ["current", "Current"],
  ["1_30", "1–30 Days Overdue"],
  ["31_60", "31–60 Days Overdue"],
  ["60_plus", "60+ Days Overdue"],
];
const BRACKET_OPTIONS = BRACKET_ENTRIES.map(([, label]) => label);
const LABEL_TO_BRACKET = Object.fromEntries(
  BRACKET_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, ArAgingBracket>;
const BRACKET_TO_LABEL = Object.fromEntries(BRACKET_ENTRIES) as Record<ArAgingBracket, string>;

function bracketBadge(bracket: ArAgingBracket, days: number) {
  if (bracket === "current") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 caption-5 font-semibold text-success">
        <CheckCircle2 aria-hidden="true" className="size-3" />
        <span>Current</span>
      </span>
    );
  }
  if (bracket === "1_30") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-0.5 caption-5 font-semibold text-warning">
        <Clock aria-hidden="true" className="size-3" />
        <span>{days}d (1–30)</span>
      </span>
    );
  }
  if (bracket === "31_60") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-warning/25 px-2.5 py-0.5 caption-5 font-semibold text-warning">
        <AlertTriangle aria-hidden="true" className="size-3" />
        <span>{days}d (31–60)</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-danger/15 px-2.5 py-0.5 caption-5 font-semibold text-danger">
      <AlertCircle aria-hidden="true" className="size-3" />
      <span>{days}d (60+)</span>
    </span>
  );
}

export interface ArAgingReportViewProps {
  basePath: string;
  timezone: string;
  currency: string;
  data: ArAgingReportData | null;
  filters: { as_of?: string; bracket?: string; q?: string };
  error: string | null;
}

export function ArAgingReportView({
  basePath,
  timezone,
  currency,
  data,
  filters,
  error,
}: ArAgingReportViewProps) {
  const router = useRouter();
  const baseId = useId();
  const [, startTransition] = useTransition();

  const [asOf, setAsOf] = useState(filters.as_of ?? data?.as_of ?? todayInTimeZone(timezone));
  const [bracketFilter, setBracketFilter] = useState(filters.bracket ?? "");
  const [query, setQuery] = useState(filters.q ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function applyFilters(next: { as_of?: string; bracket?: string; q?: string }) {
    const qs = new URLSearchParams();
    const d = next.as_of ?? asOf;
    const b = next.bracket ?? bracketFilter;
    const q = (next.q ?? query).trim();

    if (d) qs.set("as_of", d);
    if (b) qs.set("bracket", b);
    if (q) qs.set("q", q);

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
      applyFilters({ q: val });
    }, 300);
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/40 bg-surface p-8 text-center"
      >
        <AlertCircle aria-hidden="true" className="size-8 text-danger" />
        <p className="title-3 font-semibold text-fg">Unable to load AR Aging report</p>
        <p className="body-6 text-fg-muted">{error ?? "Unexpected empty report."}</p>
        <button
          type="button"
          onClick={() => router.refresh()}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const { brackets } = data;
  const totalAr = brackets.total_ar.amount || 0;
  const pct = (val: number) => (totalAr > 0 ? Math.round((val / totalAr) * 100) : 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Aging Bracket KPI Cards */}
      <section aria-label="AR aging brackets summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => {
            setBracketFilter("");
            applyFilters({ bracket: "" });
          }}
          className={`rounded-xl border p-4 text-left shadow-sm transition-colors dark:shadow-none ${
            bracketFilter === ""
              ? "border-accent bg-surface ring-2 ring-accent/25"
              : "border-border bg-surface hover:bg-surface-muted"
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Total Unpaid AR</span>
            <Wallet aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 title-1 font-bold tabular-nums text-fg">
            {formatMoney(brackets.total_ar.amount, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">{brackets.total_ar.count} open bills</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setBracketFilter("current");
            applyFilters({ bracket: "current" });
          }}
          className={`rounded-xl border p-4 text-left shadow-sm transition-colors dark:shadow-none ${
            bracketFilter === "current"
              ? "border-success bg-surface ring-2 ring-success/25"
              : "border-border bg-surface hover:bg-surface-muted"
          }`}
        >
          <p className="caption-1 text-fg-muted">Current</p>
          <p className="mt-2 title-1 font-bold tabular-nums text-success">
            {formatMoney(brackets.current.amount, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {brackets.current.count} bills ({pct(brackets.current.amount)}%)
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setBracketFilter("1_30");
            applyFilters({ bracket: "1_30" });
          }}
          className={`rounded-xl border p-4 text-left shadow-sm transition-colors dark:shadow-none ${
            bracketFilter === "1_30"
              ? "border-warning bg-surface ring-2 ring-warning/25"
              : "border-border bg-surface hover:bg-surface-muted"
          }`}
        >
          <p className="caption-1 text-fg-muted">1–30 Days</p>
          <p className="mt-2 title-1 font-bold tabular-nums text-warning">
            {formatMoney(brackets.days_1_30.amount, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {brackets.days_1_30.count} bills ({pct(brackets.days_1_30.amount)}%)
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setBracketFilter("31_60");
            applyFilters({ bracket: "31_60" });
          }}
          className={`rounded-xl border p-4 text-left shadow-sm transition-colors dark:shadow-none ${
            bracketFilter === "31_60"
              ? "border-warning bg-surface ring-2 ring-warning/25"
              : "border-border bg-surface hover:bg-surface-muted"
          }`}
        >
          <p className="caption-1 text-fg-muted">31–60 Days</p>
          <p className="mt-2 title-1 font-bold tabular-nums text-warning">
            {formatMoney(brackets.days_31_60.amount, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {brackets.days_31_60.count} bills ({pct(brackets.days_31_60.amount)}%)
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setBracketFilter("60_plus");
            applyFilters({ bracket: "60_plus" });
          }}
          className={`rounded-xl border p-4 text-left shadow-sm transition-colors dark:shadow-none ${
            bracketFilter === "60_plus"
              ? "border-danger bg-surface ring-2 ring-danger/25"
              : "border-border bg-surface hover:bg-surface-muted"
          }`}
        >
          <p className="caption-1 text-fg-muted">60+ Days</p>
          <p className="mt-2 title-1 font-bold tabular-nums text-danger">
            {formatMoney(brackets.days_60_plus.amount, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {brackets.days_60_plus.count} bills ({pct(brackets.days_60_plus.amount)}%)
          </p>
        </button>
      </section>

      {/* Visual Aging Distribution Bar */}
      {totalAr > 0 && (
        <section
          aria-label="Aging proportion breakdown"
          className="rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none"
        >
          <div className="mb-2 flex items-center justify-between caption-5 text-fg-muted">
            <span className="font-semibold text-fg">
              AR Aging Composition as of {formatDate(data.as_of, timezone)}
            </span>
            <span>{formatMoney(totalAr, currency)} total</span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              style={{ width: `${pct(brackets.current.amount)}%` }}
              className="bg-success transition-all"
              title={`Current: ${pct(brackets.current.amount)}%`}
            />
            <div
              style={{ width: `${pct(brackets.days_1_30.amount)}%` }}
              className="bg-accent transition-all"
              title={`1–30 days: ${pct(brackets.days_1_30.amount)}%`}
            />
            <div
              style={{ width: `${pct(brackets.days_31_60.amount)}%` }}
              className="bg-warning transition-all"
              title={`31–60 days: ${pct(brackets.days_31_60.amount)}%`}
            />
            <div
              style={{ width: `${pct(brackets.days_60_plus.amount)}%` }}
              className="bg-danger transition-all"
              title={`60+ days: ${pct(brackets.days_60_plus.amount)}%`}
            />
          </div>
        </section>
      )}

      {/* Filters */}
      <section
        aria-label="Filter AR aging report"
        className="rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor={`${baseId}-asof`} className="mb-1.5 block title-4 text-fg">
              As of Date
            </label>
            <input
              id={`${baseId}-asof`}
              type="date"
              value={asOf}
              onChange={(e) => {
                setAsOf(e.target.value);
                applyFilters({ as_of: e.target.value });
              }}
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg"
            />
          </div>

          <Combobox
            label="Overdue Bracket"
            allLabel="All Overdue Brackets"
            options={BRACKET_OPTIONS}
            value={bracketFilter ? (BRACKET_TO_LABEL[bracketFilter as ArAgingBracket] ?? "") : ""}
            onChange={(label) => {
              const next = label ? (LABEL_TO_BRACKET[label] ?? "") : "";
              setBracketFilter(next);
              applyFilters({ bracket: next });
            }}
            placeholder="Filter bracket"
          />

          <div>
            <label htmlFor={`${baseId}-search`} className="mb-1.5 block title-4 text-fg">
              Search Customer / Invoice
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
                placeholder="INV-2026-0001, customer..."
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-3 pl-9 body-3 text-fg placeholder:text-fg-subtle"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Table */}
      {data.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface p-10 text-center">
          <CheckCircle2 aria-hidden="true" className="size-8 text-success" />
          <p className="title-3 font-semibold text-fg">No unpaid receivables in this view</p>
          <p className="max-w-md body-6 text-fg-muted">
            All matching customer bills are settled as of {formatDate(data.as_of, timezone)}.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm dark:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60 caption-1 text-fg-muted">
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Aging Bracket</th>
                  <th className="px-4 py-3 text-right">Billed</th>
                  <th className="px-4 py-3 text-right">Paid (As Of)</th>
                  <th className="px-4 py-3 text-right">Unpaid Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border body-6">
                {data.items.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3.5 align-top font-semibold text-fg">
                      {row.invoice_number}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-fg">{row.customer_name}</p>
                      <p className="caption-5 text-fg-muted">
                        {row.customer_code}
                        {row.customer_phone ? ` • ${row.customer_phone}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top tabular-nums text-fg">
                      {formatDate(row.due_date ?? row.issue_date, timezone)}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {bracketBadge(row.bracket, row.days_overdue)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top tabular-nums text-fg">
                      {formatMoney(row.total_amount, row.currency || currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top tabular-nums text-success">
                      {formatMoney(row.amount_paid_as_of, row.currency || currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-bold tabular-nums text-warning">
                      {formatMoney(row.balance_due_as_of, row.currency || currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-border bg-surface-muted/40 px-4 py-3 caption-5 text-fg-muted">
            Showing {data.items.length} unpaid {data.items.length === 1 ? "bill" : "bills"}
            {bracketFilter
              ? ` in ${AR_BRACKET_LABELS[bracketFilter as ArAgingBracket]}`
              : ""}{" "}
            as of {formatDate(data.as_of, timezone)}.
          </div>
        </div>
      )}
    </div>
  );
}
