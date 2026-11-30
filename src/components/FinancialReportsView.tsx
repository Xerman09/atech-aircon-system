"use client";

import {
  AlertCircle,
  BarChart3,
  Receipt,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { formatDate, formatMoney } from "@/lib/format";
import type { AccountingBasis, FinancialReportData } from "@/lib/reports";

export interface FinancialReportsViewProps {
  basePath: string;
  timezone: string;
  currency: string;
  data: FinancialReportData | null;
  filters: { date_from?: string; date_to?: string; basis: AccountingBasis };
  error: string | null;
}

export function FinancialReportsView({
  basePath,
  timezone,
  currency,
  data,
  filters,
  error,
}: FinancialReportsViewProps) {
  const router = useRouter();
  const baseId = useId();
  const [, startTransition] = useTransition();

  const [dateFrom, setDateFrom] = useState(filters.date_from ?? data?.date_from ?? "");
  const [dateTo, setDateTo] = useState(filters.date_to ?? data?.date_to ?? "");
  const [basis, setBasis] = useState<AccountingBasis>(filters.basis);

  function applyFilters(next: { date_from?: string; date_to?: string; basis?: AccountingBasis }) {
    const qs = new URLSearchParams();
    const df = next.date_from ?? dateFrom;
    const dt = next.date_to ?? dateTo;
    const b = next.basis ?? basis;

    if (df) qs.set("date_from", df);
    if (dt) qs.set("date_to", dt);
    qs.set("basis", b);

    startTransition(() => {
      router.push(`${basePath}?${qs.toString()}`);
    });
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/40 bg-surface p-8 text-center"
      >
        <AlertCircle aria-hidden="true" className="size-8 text-danger" />
        <p className="title-3 font-semibold text-fg">Unable to load financial reports</p>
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

  const { sales, expenses, pnl } = data;
  const salesTotal = sales.gross_sales || 0;
  const expTotal = expenses.total_expenses || 0;
  const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

  const salesRows = [
    { label: "AC Unit Sales", amount: sales.unit_sales, barClass: "bg-primary" },
    { label: "Servicing & Labor", amount: sales.servicing, barClass: "bg-accent" },
    { label: "Parts & Freon", amount: sales.parts, barClass: "bg-success" },
    { label: "Other Charges", amount: sales.other, barClass: "bg-fg-muted" },
  ];

  const expenseRows = [
    {
      label: "COGS & Parts / Freon",
      amount: expenses.by_category.cogs_parts.amount,
      count: expenses.by_category.cogs_parts.count,
      barClass: "bg-primary",
    },
    {
      label: "Fuel & Field Operations",
      amount: expenses.by_category.fuel_field_ops.amount,
      count: expenses.by_category.fuel_field_ops.count,
      barClass: "bg-accent",
    },
    {
      label: "Overhead & Utilities",
      amount: expenses.by_category.overhead.amount,
      count: expenses.by_category.overhead.count,
      barClass: "bg-warning",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Date Range & Cash vs. Accrual Basis Toggle */}
      <section
        aria-label="Report period and accounting basis"
        className="rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${baseId}-from`} className="mb-1.5 block title-4 text-fg">
                From Date
              </label>
              <input
                id={`${baseId}-from`}
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  applyFilters({ date_from: e.target.value });
                }}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg"
              />
            </div>

            <div>
              <label htmlFor={`${baseId}-to`} className="mb-1.5 block title-4 text-fg">
                To Date
              </label>
              <input
                id={`${baseId}-to`}
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  applyFilters({ date_to: e.target.value });
                }}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="title-4 text-fg">Accounting Basis</span>
            <div
              role="group"
              aria-label="Accounting basis toggle"
              className="inline-flex rounded-lg border border-border bg-surface-muted p-1"
            >
              <button
                type="button"
                aria-pressed={basis === "accrual"}
                onClick={() => {
                  setBasis("accrual");
                  applyFilters({ basis: "accrual" });
                }}
                className={`min-h-10 rounded-md px-4 py-1.5 body-6 font-semibold transition-colors ${
                  basis === "accrual"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                Accrual Basis (Billed)
              </button>
              <button
                type="button"
                aria-pressed={basis === "cash"}
                onClick={() => {
                  setBasis("cash");
                  applyFilters({ basis: "cash" });
                }}
                className={`min-h-10 rounded-md px-4 py-1.5 body-6 font-semibold transition-colors ${
                  basis === "cash"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                Cash Basis (Collected)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* P&L Headline KPI Cards */}
      <section aria-label="Profit and Loss summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">
              Gross Sales ({data.basis === "cash" ? "Cash" : "Accrual"})
            </span>
            <BarChart3 aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(pnl.gross_sales, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {sales.record_count} {data.basis === "cash" ? "posted payments" : "issued invoices"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Total Expenses</span>
            <Receipt aria-hidden="true" className="size-4 text-warning" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(pnl.total_expenses, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {expenses.expense_count} recorded {expenses.expense_count === 1 ? "entry" : "entries"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Net Income (P&amp;L)</span>
            {pnl.net_income >= 0 ? (
              <TrendingUp aria-hidden="true" className="size-4 text-success" />
            ) : (
              <TrendingDown aria-hidden="true" className="size-4 text-danger" />
            )}
          </div>
          <p
            className={`mt-2 heading-4 font-bold tabular-nums ${
              pnl.net_income >= 0 ? "text-success" : "text-danger"
            }`}
          >
            {formatMoney(pnl.net_income, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            Margin: {pnl.profit_margin_pct.toFixed(1)}%
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">
              {data.basis === "cash" ? "Accrual Comparison" : "Cash Comparison"}
            </span>
            <Wallet aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 title-1 font-bold tabular-nums text-fg">
            {formatMoney(
              data.basis === "cash"
                ? data.comparison.accrual_billed_total
                : data.comparison.cash_collected_total,
              currency,
            )}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {data.basis === "cash" ? "Total billed (Accrual)" : "Total collected (Cash)"}
          </p>
        </div>
      </section>

      {/* Sales Breakdown & Expense Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-label="Sales breakdown report"
          className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
        >
          <div className="border-b border-border pb-3">
            <h2 className="title-2 font-semibold text-fg">Sales Report (Unit Sales vs. Servicing)</h2>
            <p className="caption-5 text-fg-muted">
              {formatDate(data.date_from, timezone)} – {formatDate(data.date_to, timezone)} &middot;{" "}
              {data.basis === "cash" ? "Cash Basis" : "Accrual Basis"}
            </p>
          </div>
          <div className="space-y-4">
            {salesRows.map((row) => {
              const p = pct(row.amount, salesTotal);
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between body-6">
                    <span className="font-medium text-fg">{row.label}</span>
                    <span className="font-semibold tabular-nums text-fg">
                      {formatMoney(row.amount, currency)} ({p}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div style={{ width: `${p}%` }} className={`h-full ${row.barClass}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section
          aria-label="Expense breakdown report"
          className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
        >
          <div className="border-b border-border pb-3">
            <h2 className="title-2 font-semibold text-fg">Expense Report (By Category)</h2>
            <p className="caption-5 text-fg-muted">
              {formatDate(data.date_from, timezone)} – {formatDate(data.date_to, timezone)}
            </p>
          </div>
          <div className="space-y-4">
            {expenseRows.map((row) => {
              const p = pct(row.amount, expTotal);
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between body-6">
                    <span className="font-medium text-fg">
                      {row.label}{" "}
                      <span className="caption-5 text-fg-muted">({row.count})</span>
                    </span>
                    <span className="font-semibold tabular-nums text-fg">
                      {formatMoney(row.amount, currency)} ({p}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div style={{ width: `${p}%` }} className={`h-full ${row.barClass}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Profit & Loss Statement Table */}
      <section
        aria-label="Profit and Loss statement"
        className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm dark:shadow-none"
      >
        <div className="border-b border-border px-5 py-4">
          <h2 className="title-2 font-semibold text-fg">
            Profit &amp; Loss Statement ({data.basis === "cash" ? "Cash Basis" : "Accrual Basis"})
          </h2>
          <p className="caption-5 text-fg-muted">
            Gross Sales &minus; Total Expenses = Net Income ({formatDate(data.date_from, timezone)}{" "}
            to {formatDate(data.date_to, timezone)})
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left body-6">
            <tbody className="divide-y divide-border">
              <tr className="bg-surface-muted/40 font-semibold text-fg">
                <td className="px-5 py-3">Gross Sales Revenue</td>
                <td className="px-5 py-3 text-right tabular-nums">
                  {formatMoney(pnl.gross_sales, currency)}
                </td>
              </tr>
              <tr>
                <td className="px-8 py-2.5 text-fg-muted">AC Unit Sales</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-fg">
                  {formatMoney(sales.unit_sales, currency)}
                </td>
              </tr>
              <tr>
                <td className="px-8 py-2.5 text-fg-muted">Servicing &amp; Labor</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-fg">
                  {formatMoney(sales.servicing, currency)}
                </td>
              </tr>
              <tr>
                <td className="px-8 py-2.5 text-fg-muted">Parts, Freon &amp; Other</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-fg">
                  {formatMoney(sales.parts + sales.other, currency)}
                </td>
              </tr>
              <tr className="bg-surface-muted/40 font-semibold text-fg">
                <td className="px-5 py-3">Less: Total Operating &amp; COGS Expenses</td>
                <td className="px-5 py-3 text-right tabular-nums text-danger">
                  -{formatMoney(pnl.total_expenses, currency)}
                </td>
              </tr>
              <tr>
                <td className="px-8 py-2.5 text-fg-muted">COGS &amp; Parts / Freon</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-fg">
                  {formatMoney(expenses.by_category.cogs_parts.amount, currency)}
                </td>
              </tr>
              <tr>
                <td className="px-8 py-2.5 text-fg-muted">Fuel &amp; Field Operations</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-fg">
                  {formatMoney(expenses.by_category.fuel_field_ops.amount, currency)}
                </td>
              </tr>
              <tr>
                <td className="px-8 py-2.5 text-fg-muted">Overhead &amp; Utilities</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-fg">
                  {formatMoney(expenses.by_category.overhead.amount, currency)}
                </td>
              </tr>
              <tr className="bg-primary/5 title-3 font-bold">
                <td className="px-5 py-4 text-fg">Net Income</td>
                <td
                  className={`px-5 py-4 text-right tabular-nums ${
                    pnl.net_income >= 0 ? "text-success" : "text-danger"
                  }`}
                >
                  {formatMoney(pnl.net_income, currency)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
