"use client";

import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  BellRing,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  DollarSign,
  FilePlus2,
  Receipt,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { formatDate, formatMoney } from "@/lib/format";
import type { SubscriptionBillingData, SubscriptionBillingFilters, SubscriptionInvoiceItem, SubscriptionInvoiceStatus, SubscriptionPaymentItem } from "@/lib/super-admin/billing";
import type { SuperAdminBusiness } from "@/lib/super-admin/businesses";
import type { PlanDefinition } from "@/lib/super-admin/plans";
import { DEFAULT_DUE_SOON_DAYS, type SubscriptionDueSoonData } from "@/lib/super-admin/reminders";
import { planName, subscriptionStatusLabel, type SubscriptionPlan } from "@/lib/super-admin/shared";
import { METHOD_LABELS, type BillableBusiness } from "./subscription-billing/labels";
import { SubscriptionBillModal } from "./subscription-billing/SubscriptionBillModal";
import { SubscriptionDueSoonPanel } from "./subscription-billing/SubscriptionDueSoonPanel";
import { SubscriptionPaymentModal } from "./subscription-billing/SubscriptionPaymentModal";

export interface SuperAdminRevenueViewProps {
  data: SubscriptionBillingData | null;
  meta: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
    as_of: string | null;
  };
  error: string | null;
  filters: SubscriptionBillingFilters;
  businesses: SuperAdminBusiness[];
  plans: PlanDefinition[];
  timeZone: string;
  /** Bills coming due and their reminder state (Due Soon tab). */
  dueSoon?: { data: SubscriptionDueSoonData | null; error: string | null };
  dueDays?: number;
  initialTab?: RevenueTab;
}

export type RevenueTab = "unpaid" | "due" | "invoices" | "payments" | "monthly";

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  partially_paid: "Partially Paid",
  overdue: "Overdue",
  paid: "Paid",
  void: "Void",
};

const LABEL_TO_STATUS: Record<string, SubscriptionInvoiceStatus> = {
  Open: "open",
  "Partially Paid": "partially_paid",
  Overdue: "overdue",
  Paid: "paid",
  Void: "void",
};

function invoiceBadgeClasses(status: string): string {
  switch (status) {
    case "paid":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900";
    case "partially_paid":
      return "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-900";
    case "overdue":
      return "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-900";
    case "void":
      return "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";
    default:
      return "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900";
  }
}

function formatMonthLabel(monthKey: string, timeZone: string): string {
  if (/^\d{4}-\d{2}$/.test(monthKey)) {
    const dt = new Date(`${monthKey}-15T12:00:00Z`);
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
      timeZone,
    }).format(dt);
  }
  return monthKey;
}

export function SuperAdminRevenueView({
  data,
  meta,
  error,
  filters,
  businesses,
  plans,
  timeZone,
  dueSoon = { data: null, error: null },
  dueDays = DEFAULT_DUE_SOON_DAYS,
  initialTab = "unpaid",
}: SuperAdminRevenueViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [activeTab, setActiveTab] = useState<RevenueTab>(initialTab);
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const [dateFrom, setDateFrom] = useState(filters.date_from ?? "");
  const [dateTo, setDateTo] = useState(filters.date_to ?? "");
  const isFirstRender = useRef(true);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );

  // Which dialog is open. Each dialog owns its own form state and resets on every open.
  const [billFor, setBillFor] = useState<{ preselectBusinessId?: number } | null>(null);
  const [payTarget, setPayTarget] = useState<SubscriptionInvoiceItem | null>(null);

  const planPriceMap = useMemo(() => {
    const map: Record<SubscriptionPlan, number> = {
      free: 0,
      starter: 999,
      pro: 1999,
      studio: 2999,
      enterprise: 4999,
    };
    for (const p of plans) {
      if (p.monthly_price_php !== null && Number.isFinite(p.monthly_price_php)) {
        map[p.plan_key] = p.monthly_price_php;
      }
    }
    return map;
  }, [plans]);

  const businessOptions = useMemo((): BillableBusiness[] => {
    const byId = new Map<number, { id: number; name: string; slug: string; plan: SubscriptionPlan }>();
    for (const b of businesses) {
      byId.set(b.id, {
        id: b.id,
        name: b.name,
        slug: b.slug,
        plan: b.subscription_plan,
      });
    }
    for (const u of data?.unpaid_customers ?? []) {
      if (!byId.has(u.business_id)) {
        byId.set(u.business_id, {
          id: u.business_id,
          name: u.business_name,
          slug: u.business_slug,
          plan: u.subscription_plan,
        });
      }
    }
    const list = Array.from(byId.values());
    const nameCount = new Map<string, number>();
    for (const b of list) nameCount.set(b.name, (nameCount.get(b.name) ?? 0) + 1);
    // Only shops that share a name get their web name added, so each picker entry stays unique.
    return list.map((b) => ({
      ...b,
      label: (nameCount.get(b.name) ?? 0) > 1 ? `${b.name} (${b.slug})` : b.name,
    }));
  }, [businesses, data?.unpaid_customers]);

  function buildUrl(next: Partial<SubscriptionBillingFilters>, nextDueDays: number = dueDays): string {
    const merged: SubscriptionBillingFilters = {
      date_from: next.date_from !== undefined ? next.date_from : filters.date_from,
      date_to: next.date_to !== undefined ? next.date_to : filters.date_to,
      status: next.status !== undefined ? next.status : filters.status,
      q: next.q !== undefined ? next.q : filters.q,
      page: next.page !== undefined ? next.page : 1,
    };
    const qs = new URLSearchParams();
    if (merged.date_from) qs.set("date_from", merged.date_from);
    if (merged.date_to) qs.set("date_to", merged.date_to);
    if (merged.status) qs.set("status", merged.status);
    if (merged.q) qs.set("q", merged.q);
    if (merged.page && merged.page > 1) qs.set("page", String(merged.page));
    if (nextDueDays !== DEFAULT_DUE_SOON_DAYS) qs.set("due_days", String(nextDueDays));
    const str = qs.toString();
    return str ? `/super-admin/revenue?${str}` : "/super-admin/revenue";
  }

  function applyFilters(next: Partial<SubscriptionBillingFilters>) {
    startTransition(() => {
      router.replace(buildUrl(next), { scroll: false });
    });
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (searchInput.trim() !== (filters.q ?? "")) {
        applyFilters({ q: searchInput.trim(), page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  function openBillModal(preselectBusinessId?: number) {
    setBillFor({ preselectBusinessId });
  }

  function openPayModal(inv: SubscriptionInvoiceItem) {
    setPayTarget(inv);
  }

  const closeBillModal = useCallback(() => setBillFor(null), []);
  const closePayModal = useCallback(() => setPayTarget(null), []);

  function handleBillIssued(invoice: SubscriptionInvoiceItem, businessName: string) {
    setBillFor(null);
    setActiveTab("invoices");
    setFeedback({
      type: "success",
      message: `Issued ${invoice.invoice_number} (${formatMoney(invoice.amount_due, "PHP")}) for ${businessName}.`,
    });
    startTransition(() => {
      router.refresh();
    });
  }

  function handlePaymentPosted(payment: SubscriptionPaymentItem) {
    const paidInvoiceNum = payTarget?.invoice_number ?? payment.invoice_number;
    const paidBizName = payTarget?.business_name ?? payment.business_name;
    setPayTarget(null);
    setFeedback({
      type: "success",
      message: `Recorded ${formatMoney(payment.amount, "PHP")} profit from ${paidBizName} on ${paidInvoiceNum}.`,
    });
    startTransition(() => {
      router.refresh();
    });
  }

  const hasFilters = Boolean(filters.date_from || filters.date_to || filters.status || filters.q);
  const summary = data?.summary;
  const unpaidCustomers = data?.unpaid_customers ?? [];
  const invoices = data?.invoices ?? [];
  const payments = data?.payments ?? [];
  const monthlyLogs = data?.monthly_logs ?? [];
  const maxMonthlyProfit = Math.max(1, ...monthlyLogs.map((m) => m.collected_profit));

  if (error && !data) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/30">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <h2 className="title-3 text-fg">Unable to load subscription billing</h2>
              <p className="body-3 mt-1 text-fg-muted">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.refresh()}
            className={buttonClasses("secondary", "md", "shrink-0")}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === "success"
              ? "flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          }
        >
          <div className="flex items-center gap-2.5 text-sm font-medium">
            {feedback.type === "success" ? (
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            ) : (
              <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      {/* Filter Bar + Action */}
      <section
        aria-label="Filter subscription profit logs and unpaid bills"
        className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rev-date-from" className="title-4 text-fg">
              From date
            </label>
            <input
              id="rev-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                applyFilters({ date_from: e.target.value || undefined, page: 1 });
              }}
              className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="rev-date-to" className="title-4 text-fg">
              To date
            </label>
            <input
              id="rev-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                applyFilters({ date_to: e.target.value || undefined, page: 1 });
              }}
              className="min-h-[44px] w-full rounded-lg border border-border bg-canvas px-3 text-sm text-fg outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <Combobox
            label="Bill Status"
            allLabel="All Bill Statuses"
            options={["Overdue", "Open", "Partially Paid", "Paid", "Void"]}
            value={filters.status ? (STATUS_LABELS[filters.status] ?? filters.status) : ""}
            onChange={(label) =>
              applyFilters({
                status: label ? (LABEL_TO_STATUS[label] ?? label) : undefined,
                page: 1,
              })
            }
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="rev-search" className="title-4 text-fg">
              Search business or invoice
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted"
              />
              <input
                id="rev-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Shop name or bill number"
                className="min-h-[44px] w-full rounded-lg border border-border bg-canvas pr-3 pl-10 text-sm text-fg outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => openBillModal()}
              className={buttonClasses("primary", "md", "w-full")}
            >
              <FilePlus2 aria-hidden="true" className="size-4" />
              Issue Subscription Bill
            </button>
          </div>
        </div>

        {hasFilters ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <p className="body-4 text-fg-muted">
              Showing filtered billing records{isPending ? " (updating...)" : "."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setDateFrom("");
                setDateTo("");
                startTransition(() => {
                  router.replace("/super-admin/revenue", { scroll: false });
                });
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-fg hover:bg-surface-muted"
            >
              <X aria-hidden="true" className="size-3.5" />
              Clear Filters
            </button>
          </div>
        ) : null}
      </section>

      {/* KPI Summary Cards */}
      <section aria-label="Subscription profit and unpaid summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <p className="caption-3 text-fg-muted">Subscription Profit Collected</p>
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <TrendingUp aria-hidden="true" className="size-4" />
            </span>
          </div>
          <p className="heading-3 mt-2 text-fg">
            {formatMoney(summary?.collected_revenue ?? 0, "PHP")}
          </p>
          <p className="body-4 mt-1 text-fg-muted">
            {summary?.payment_count ?? 0} payments collected •{" "}
            {formatMoney(summary?.billed_in_period ?? 0, "PHP")} billed
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <p className="caption-3 text-fg-muted">Unpaid Client Balances</p>
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Users aria-hidden="true" className="size-4" />
            </span>
          </div>
          <p className="heading-3 mt-2 text-fg">
            {formatMoney(summary?.total_unpaid_balance ?? 0, "PHP")}
          </p>
          <p className="body-4 mt-1 text-fg-muted">
            {summary?.unpaid_business_count ?? 0} unpaid shops across{" "}
            {summary?.open_invoice_count ?? 0} open bills
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <p className="caption-3 text-fg-muted">Overdue Past-Due Balances</p>
            <span
              className={
                (summary?.overdue_balance ?? 0) > 0
                  ? "inline-flex size-9 items-center justify-center rounded-lg bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                  : "inline-flex size-9 items-center justify-center rounded-lg bg-surface-muted text-fg-muted"
              }
            >
              <AlertTriangle aria-hidden="true" className="size-4" />
            </span>
          </div>
          <p
            className={
              (summary?.overdue_balance ?? 0) > 0
                ? "heading-3 mt-2 text-red-700 dark:text-red-300"
                : "heading-3 mt-2 text-fg"
            }
          >
            {formatMoney(summary?.overdue_balance ?? 0, "PHP")}
          </p>
          <p className="body-4 mt-1 text-fg-muted">
            Requires immediate follow-up or suspension review
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <p className="caption-3 text-fg-muted">Expected Monthly Fees</p>
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-accent-subtle text-accent-strong">
              <DollarSign aria-hidden="true" className="size-4" />
            </span>
          </div>
          <p className="heading-3 mt-2 text-fg">
            {formatMoney(summary?.monthly_recurring_run_rate ?? 0, "PHP")}
          </p>
          <p className="body-4 mt-1 text-fg-muted">
            Expected monthly fees from active paying shops
          </p>
        </div>
      </section>

      {/* Switchable Ledger Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Subscription billing views">
        {(
          [
            { key: "unpaid", label: `Unpaid Clients (${unpaidCustomers.length})`, icon: AlertTriangle },
            { key: "due", label: `Due Soon (${dueSoon.data?.summary.invoice_count ?? 0})`, icon: BellRing },
            { key: "invoices", label: `Subscription Bills (${meta.total})`, icon: Receipt },
            { key: "payments", label: `Payments Received (${payments.length})`, icon: Banknote },
            { key: "monthly", label: `Monthly Profit (${monthlyLogs.length})`, icon: Calendar },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={
                active
                  ? "inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-sm"
                  : "inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-muted"
              }
            >
              <Icon aria-hidden="true" className="size-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "due" ? (
        <SubscriptionDueSoonPanel
          data={dueSoon.data}
          error={dueSoon.error}
          days={dueDays}
          timeZone={timeZone}
          refreshing={isPending}
          onDaysChange={(d) => {
            startTransition(() => {
              router.replace(buildUrl({ page: filters.page }, d), { scroll: false });
            });
          }}
          onFeedback={(type, message) => setFeedback({ type, message })}
          onRefresh={() => {
            startTransition(() => {
              router.refresh();
            });
          }}
        />
      ) : null}

      {/* TAB 1: Unpaid & Overdue Client Businesses Ranking */}
      {activeTab === "unpaid" ? (
        <section
          aria-label="Client businesses ranked by unpaid subscription balance"
          className="rounded-xl border border-border bg-surface shadow-sm dark:shadow-none"
        >
          <div className="border-b border-border px-5 py-4">
            <h2 className="title-2 text-fg">Unpaid &amp; Overdue Client Businesses</h2>
            <p className="body-4 mt-0.5 text-fg-muted">
              Ranked from highest unpaid subscription balance and longest overdue duration.
            </p>
          </div>

          {unpaidCustomers.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <CheckCircle2 aria-hidden="true" className="size-8 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="title-3 text-fg">Zero unpaid subscription balances</p>
                <p className="body-3 mt-1 text-fg-muted">
                  All issued client subscription fees are settled. Issue a new bill when a cycle begins.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openBillModal()}
                className={buttonClasses("primary", "md")}
              >
                <FilePlus2 aria-hidden="true" className="size-4" />
                Issue Subscription Bill
              </button>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-canvas/60 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    <tr>
                      <th className="px-4 py-3">Rank &amp; Business</th>
                      <th className="px-4 py-3">Owner Contact</th>
                      <th className="px-4 py-3">Plan / Billing</th>
                      <th className="px-4 py-3">Open / Overdue Bills</th>
                      <th className="px-4 py-3">Oldest Due</th>
                      <th className="px-4 py-3 text-right">Unpaid Balance</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {unpaidCustomers.map((c, idx) => (
                      <tr key={c.business_id} className="hover:bg-surface-muted/40">
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex items-start gap-2.5">
                            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-xs font-bold text-accent-strong">
                              #{idx + 1}
                            </span>
                            <div>
                              <p className="font-semibold text-fg">{c.business_name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs text-fg-muted">
                          <p className="font-medium text-fg">{c.owner_name ?? "No owner on file"}</p>
                          {c.owner_email ? <p>{c.owner_email}</p> : null}
                          {c.phone ? <p>{c.phone}</p> : null}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs">
                          <span className="inline-flex rounded-full bg-surface-muted px-2.5 py-0.5 font-semibold uppercase text-fg">
                            {planName(c.subscription_plan)}
                          </span>
                          <p className="mt-1 text-fg-muted">{subscriptionStatusLabel(c.subscription_status)}</p>
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs">
                          <p className="font-medium text-fg">{c.open_invoice_count} open bill(s)</p>
                          {c.overdue_invoice_count > 0 ? (
                            <p className="font-semibold text-red-600 dark:text-red-400">
                              {c.overdue_invoice_count} overdue
                            </p>
                          ) : (
                            <p className="text-fg-muted">None overdue</p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs">
                          <p className="text-fg">
                            {c.oldest_due_date ? formatDate(c.oldest_due_date, timeZone) : "—"}
                          </p>
                          {c.max_days_overdue > 0 ? (
                            <span className="mt-1 inline-flex rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-900">
                              {c.max_days_overdue} days overdue
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 text-right align-top">
                          <p className="font-bold text-fg">
                            {formatMoney(c.total_balance_due, "PHP")}
                          </p>
                          {c.overdue_balance > 0 ? (
                            <p className="text-xs font-medium text-red-600 dark:text-red-400">
                              Overdue: {formatMoney(c.overdue_balance, "PHP")}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 text-right align-top">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSearchInput(c.business_name);
                                setActiveTab("invoices");
                                applyFilters({ q: c.business_name, page: 1 });
                              }}
                              className={buttonClasses("secondary", "sm")}
                            >
                              View Bills
                            </button>
                            <button
                              type="button"
                              onClick={() => openBillModal(c.business_id)}
                              className={buttonClasses("primary", "sm")}
                            >
                              New Bill
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 p-4 lg:hidden">
                {unpaidCustomers.map((c, idx) => (
                  <article
                    key={c.business_id}
                    className="rounded-xl border border-border bg-canvas p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-accent-strong">#{idx + 1} Unpaid</span>
                        <h3 className="title-4 text-fg">{c.business_name}</h3>
                        <p className="text-xs text-fg-muted">
                          {planName(c.subscription_plan)} plan
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-fg">
                          {formatMoney(c.total_balance_due, "PHP")}
                        </p>
                        {c.max_days_overdue > 0 ? (
                          <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                            {c.max_days_overdue}d overdue
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-fg-muted">
                      {c.owner_name ?? "No owner"} {c.phone ? `• ${c.phone}` : ""} •{" "}
                      {c.open_invoice_count} open bill(s)
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput(c.business_name);
                          setActiveTab("invoices");
                          applyFilters({ q: c.business_name, page: 1 });
                        }}
                        className={buttonClasses("secondary", "sm", "flex-1")}
                      >
                        View Bills
                      </button>
                      <button
                        type="button"
                        onClick={() => openBillModal(c.business_id)}
                        className={buttonClasses("primary", "sm", "flex-1")}
                      >
                        New Bill
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      ) : null}

      {/* TAB 2: Subscription Invoices Ledger */}
      {activeTab === "invoices" ? (
        <section
          aria-label="Subscription invoices ledger"
          className="rounded-xl border border-border bg-surface shadow-sm dark:shadow-none"
        >
          <div className="border-b border-border px-5 py-4">
            <h2 className="title-2 text-fg">Subscription Fee Invoices</h2>
            <p className="body-4 mt-0.5 text-fg-muted">
              Track issued billing statements and record GCash, bank transfer, or cash collections.
            </p>
          </div>

          {invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <Receipt aria-hidden="true" className="size-8 text-fg-muted" />
              <div>
                <p className="title-3 text-fg">No subscription invoices match</p>
                <p className="body-3 mt-1 text-fg-muted">
                  Issue a monthly or annual subscription fee invoice to start tracking collections.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openBillModal()}
                className={buttonClasses("primary", "md")}
              >
                <FilePlus2 aria-hidden="true" className="size-4" />
                Issue Subscription Bill
              </button>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-canvas/60 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    <tr>
                      <th className="px-4 py-3">Invoice #</th>
                      <th className="px-4 py-3">Client Business</th>
                      <th className="px-4 py-3">Billing Period</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3 text-right">Billed</th>
                      <th className="px-4 py-3 text-right">Collected</th>
                      <th className="px-4 py-3 text-right">Balance</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {invoices.map((inv) => {
                      const canPay = inv.balance_due > 0 && inv.status !== "void";
                      return (
                        <tr key={inv.id} className="hover:bg-surface-muted/40">
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-mono font-semibold text-fg">{inv.invoice_number}</p>
                            <p className="text-xs text-fg-muted">{planName(inv.plan_key)} plan</p>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-semibold text-fg">{inv.business_name}</p>
                          </td>
                          <td className="px-4 py-3.5 align-top text-xs text-fg-muted">
                            {formatDate(inv.billing_period_start, timeZone)} –{" "}
                            {formatDate(inv.billing_period_end, timeZone)}
                          </td>
                          <td className="px-4 py-3.5 align-top text-xs">
                            <p className="text-fg">{formatDate(inv.due_date, timeZone)}</p>
                            {inv.days_overdue > 0 ? (
                              <p className="font-semibold text-red-600 dark:text-red-400">
                                {inv.days_overdue}d late
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5 text-right align-top text-fg">
                            {formatMoney(inv.amount_due, "PHP")}
                          </td>
                          <td className="px-4 py-3.5 text-right align-top text-emerald-700 dark:text-emerald-300">
                            {formatMoney(inv.amount_paid, "PHP")}
                          </td>
                          <td className="px-4 py-3.5 text-right align-top font-semibold text-fg">
                            {formatMoney(inv.balance_due, "PHP")}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${invoiceBadgeClasses(inv.status)}`}
                            >
                              {STATUS_LABELS[inv.status] ?? inv.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right align-top">
                            {canPay ? (
                              <button
                                type="button"
                                onClick={() => openPayModal(inv)}
                                className={buttonClasses("primary", "sm")}
                              >
                                <CreditCard aria-hidden="true" className="size-3.5" />
                                Record Payment
                              </button>
                            ) : (
                              <span className="text-xs text-fg-muted">Settled</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 p-4 lg:hidden">
                {invoices.map((inv) => {
                  const canPay = inv.balance_due > 0 && inv.status !== "void";
                  return (
                    <article
                      key={inv.id}
                      className="rounded-xl border border-border bg-canvas p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-semibold text-accent-strong">
                            {inv.invoice_number} • {planName(inv.plan_key)} plan
                          </p>
                          <h3 className="title-4 text-fg">{inv.business_name}</h3>
                        </div>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${invoiceBadgeClasses(inv.status)}`}
                        >
                          {STATUS_LABELS[inv.status] ?? inv.status}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-fg-muted">
                        <p>Billed: {formatMoney(inv.amount_due, "PHP")}</p>
                        <p className="text-right font-semibold text-fg">
                          Balance: {formatMoney(inv.balance_due, "PHP")}
                        </p>
                        <p>Due: {formatDate(inv.due_date, timeZone)}</p>
                        <p className="text-right">
                          {inv.days_overdue > 0 ? `${inv.days_overdue} days late` : "On schedule"}
                        </p>
                      </div>
                      {canPay ? (
                        <button
                          type="button"
                          onClick={() => openPayModal(inv)}
                          className={buttonClasses("primary", "sm", "mt-3 w-full")}
                        >
                          <CreditCard aria-hidden="true" className="size-3.5" />
                          Record Payment
                        </button>
                      ) : null}
                    </article>
                  );
                })}
              </div>

              {meta.total_pages > 1 ? (
                <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-fg-muted">
                  <span>
                    Page {meta.page} of {meta.total_pages} ({meta.total} invoices)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={meta.page <= 1}
                      onClick={() => applyFilters({ page: meta.page - 1 })}
                      className={buttonClasses("secondary", "sm")}
                    >
                      <ChevronLeft aria-hidden="true" className="size-4" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={meta.page >= meta.total_pages}
                      onClick={() => applyFilters({ page: meta.page + 1 })}
                      className={buttonClasses("secondary", "sm")}
                    >
                      Next
                      <ChevronRight aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {/* TAB 3: Collected Subscription Fee Profit Logs */}
      {activeTab === "payments" ? (
        <section
          aria-label="Collected subscription profit payment logs"
          className="rounded-xl border border-border bg-surface shadow-sm dark:shadow-none"
        >
          <div className="border-b border-border px-5 py-4">
            <h2 className="title-2 text-fg">Collected Subscription Payment Logs</h2>
            <p className="body-4 mt-0.5 text-fg-muted">
              Chronological profit log of subscription fee payments posted by client aircon shops.
            </p>
          </div>

          {payments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <Banknote aria-hidden="true" className="size-8 text-fg-muted" />
              <div>
                <p className="title-3 text-fg">No collected payments yet</p>
                <p className="body-3 mt-1 text-fg-muted">
                  Post a payment against any open subscription bill to log platform revenue.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-canvas/60 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    <tr>
                      <th className="px-4 py-3">Payment Date</th>
                      <th className="px-4 py-3">Client Business</th>
                      <th className="px-4 py-3">Invoice #</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Reference / OR #</th>
                      <th className="px-4 py-3 text-right">Profit Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-surface-muted/40">
                        <td className="px-4 py-3.5 align-top text-xs font-medium text-fg">
                          {formatDate(p.payment_date, timeZone)}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-semibold text-fg">{p.business_name}</p>
                        </td>
                        <td className="px-4 py-3.5 align-top font-mono text-xs text-fg">
                          {p.invoice_number}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs">
                          <span className="inline-flex rounded-full bg-surface-muted px-2.5 py-0.5 font-semibold text-fg">
                            {METHOD_LABELS[p.method] ?? p.method}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs text-fg-muted">
                          {p.reference_number ? `Ref: ${p.reference_number}` : "—"}
                          {p.or_number ? ` • OR: ${p.or_number}` : ""}
                        </td>
                        <td className="px-4 py-3.5 text-right align-top font-bold text-emerald-700 dark:text-emerald-300">
                          {formatMoney(p.amount, "PHP")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 p-4 lg:hidden">
                {payments.map((p) => (
                  <article key={p.id} className="rounded-xl border border-border bg-canvas p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-fg-muted">{formatDate(p.payment_date, timeZone)}</p>
                        <h3 className="title-4 text-fg">{p.business_name}</h3>
                        <p className="font-mono text-xs text-fg-muted">
                          {p.invoice_number} • {METHOD_LABELS[p.method] ?? p.method}
                        </p>
                        {p.reference_number || p.or_number ? (
                          <p className="mt-1 text-xs text-fg-muted">
                            {p.reference_number ? `Ref: ${p.reference_number}` : ""}
                            {p.reference_number && p.or_number ? " • " : ""}
                            {p.or_number ? `OR: ${p.or_number}` : ""}
                          </p>
                        ) : null}
                      </div>
                      <p className="font-bold text-emerald-700 dark:text-emerald-300">
                        {formatMoney(p.amount, "PHP")}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      ) : null}

      {/* TAB 4: Monthly Collected Profit Summary */}
      {activeTab === "monthly" ? (
        <section
          aria-label="Monthly subscription fee profit summary"
          className="rounded-xl border border-border bg-surface shadow-sm dark:shadow-none"
        >
          <div className="border-b border-border px-5 py-4">
            <h2 className="title-2 text-fg">Monthly Subscription Profit Breakdown</h2>
            <p className="body-4 mt-0.5 text-fg-muted">
              Total subscription fees collected each month across all paying client aircon businesses.
            </p>
          </div>

          {monthlyLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <Calendar aria-hidden="true" className="size-8 text-fg-muted" />
              <div>
                <p className="title-3 text-fg">No monthly profit history yet</p>
                <p className="body-3 mt-1 text-fg-muted">
                  Monthly totals appear automatically as subscription payments are posted.
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {monthlyLogs.map((m) => {
                const widthPct = Math.max(6, Math.round((m.collected_profit / maxMonthlyProfit) * 100));
                return (
                  <div key={m.month} className="flex flex-col gap-2 px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="title-4 text-fg">{formatMonthLabel(m.month, timeZone)}</p>
                        <p className="text-xs text-fg-muted">
                          {m.payment_count} payment(s) across {m.paying_businesses} paying business(es)
                        </p>
                      </div>
                      <p className="heading-4 font-bold text-emerald-700 dark:text-emerald-300">
                        {formatMoney(m.collected_profit, "PHP")}
                      </p>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-sky-500 transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {billFor ? (
        <SubscriptionBillModal
          businesses={businessOptions}
          planPrices={planPriceMap}
          timeZone={timeZone}
          preselectBusinessId={billFor.preselectBusinessId}
          onClose={closeBillModal}
          onIssued={handleBillIssued}
        />
      ) : null}

      {payTarget ? (
        <SubscriptionPaymentModal
          invoice={payTarget}
          timeZone={timeZone}
          onClose={closePayModal}
          onPosted={handlePaymentPosted}
        />
      ) : null}
    </div>
  );
}
