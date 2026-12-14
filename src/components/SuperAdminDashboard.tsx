"use client";

import {
  AlertCircle,
  Ban,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { formatDate, formatDateTime, formatTimeZoneLabel } from "@/lib/format";
import type { BusinessFilters, BusinessesMeta, SuperAdminBusiness } from "@/lib/super-admin/businesses";
import type { PlatformMetrics } from "@/lib/super-admin/metrics";
import {
  BUSINESS_STATUS_LABELS,
  PLAN_NAMES,
  SUBSCRIPTION_STATUS_LABELS,
  type BusinessStatus,
  type SubscriptionPlan,
  type SubscriptionStatus,
} from "@/lib/super-admin/shared";
import {
  updateBusinessStatusAction,
  updateBusinessSubscriptionAction,
} from "@/lib/super-admin-actions";

const STATUS_OPTIONS: BusinessStatus[] = ["pending", "active", "suspended", "closed"];
const PLAN_OPTIONS: SubscriptionPlan[] = ["free", "starter", "pro", "studio", "enterprise"];
const SUB_STATUS_OPTIONS: SubscriptionStatus[] = [
  "trialing",
  "active",
  "past_due",
  "cancelled",
  "expired",
];

const CURRENCY_NAMES: Record<string, string> = { PHP: "Philippine peso", USD: "US dollar" };

function currencyName(code: string): string {
  return CURRENCY_NAMES[code] ?? code;
}

function StatusBadge({ status }: { status: BusinessStatus }) {
  if (status === "active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-success">
        <CheckCircle2 aria-hidden="true" className="size-3.5" />
        <span>Active</span>
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-warning">
        <Clock aria-hidden="true" className="size-3.5" />
        <span>Pending</span>
      </span>
    );
  }
  if (status === "suspended") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-destructive">
        <Ban aria-hidden="true" className="size-3.5" />
        <span>Suspended</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-fg-muted">
      <X aria-hidden="true" className="size-3.5" />
      <span>Closed</span>
    </span>
  );
}

function SubscriptionBadge({ plan, status }: { plan: SubscriptionPlan; status: SubscriptionStatus }) {
  const statusLabel = SUBSCRIPTION_STATUS_LABELS[status] ?? status;
  const tone =
    status === "active"
      ? "text-success"
      : status === "past_due" || status === "expired"
        ? "text-destructive"
        : status === "trialing"
          ? "text-accent-strong"
          : "text-fg-muted";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="rounded-md border border-border bg-surface px-2 py-0.5 caption-5 font-semibold uppercase text-fg">
        {PLAN_NAMES[plan] ?? plan}
      </span>
      <span className={`caption-5 font-medium ${tone}`}>{statusLabel}</span>
    </div>
  );
}

export interface SuperAdminDashboardProps {
  metrics: PlatformMetrics | null;
  metricsError: string | null;
  businesses: SuperAdminBusiness[];
  meta: BusinessesMeta;
  businessesError: string | null;
  filters: BusinessFilters;
  timeZone: string;
  basePath?: string;
  showMetrics?: boolean;
}

export function SuperAdminDashboard({
  metrics,
  metricsError,
  businesses,
  meta,
  businessesError,
  filters,
  timeZone,
  basePath = "/super-admin",
  showMetrics = true,
}: SuperAdminDashboardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const [busyId, setBusyId] = useState<number | null>(null);

  // Business detail modal state
  const [detailTarget, setDetailTarget] = useState<SuperAdminBusiness | null>(null);

  // Suspend modal state
  const [suspendTarget, setSuspendTarget] = useState<SuperAdminBusiness | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  // Subscription modal state
  const [subTarget, setSubTarget] = useState<SuperAdminBusiness | null>(null);
  const [subPlan, setSubPlan] = useState<SubscriptionPlan>("free");
  const [subStatus, setSubStatus] = useState<SubscriptionStatus>("trialing");
  const [subExpires, setSubExpires] = useState("");

  const isFirstRender = useRef(true);

  function buildUrl(next: Partial<BusinessFilters>): string {
    const merged: BusinessFilters = {
      q: next.q !== undefined ? next.q : (filters.q ?? ""),
      status: next.status !== undefined ? next.status : (filters.status ?? ""),
      plan: next.plan !== undefined ? next.plan : (filters.plan ?? ""),
      subscription_status:
        next.subscription_status !== undefined
          ? next.subscription_status
          : (filters.subscription_status ?? ""),
      page: next.page !== undefined ? next.page : 1,
    };
    const qs = new URLSearchParams();
    if (merged.q) qs.set("q", merged.q);
    if (merged.status) qs.set("status", merged.status);
    if (merged.plan) qs.set("plan", merged.plan);
    if (merged.subscription_status) qs.set("subscription_status", merged.subscription_status);
    if (merged.page && merged.page > 1) qs.set("page", String(merged.page));
    const str = qs.toString();
    return str ? `${basePath}?${str}` : basePath;
  }

  function applyFilters(next: Partial<BusinessFilters>) {
    startTransition(() => {
      router.replace(buildUrl(next), { scroll: false });
    });
  }

  // Debounce search input (300ms)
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

  // Escape closes modals
  useEffect(() => {
    if (!suspendTarget && !subTarget && !detailTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSuspendTarget(null);
        setSubTarget(null);
        setDetailTarget(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [suspendTarget, subTarget, detailTarget]);

  async function handleQuickApprove(biz: SuperAdminBusiness) {
    setFeedback(null);
    setBusyId(biz.id);
    const res = await updateBusinessStatusAction({ businessId: biz.id, status: "active" });
    setBusyId(null);
    if (res.ok) {
      setFeedback({ type: "success", message: `${biz.name} is now active.` });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error ?? "Unable to approve business." });
    }
  }

  async function handleConfirmSuspend(e: React.FormEvent) {
    e.preventDefault();
    if (!suspendTarget) return;
    setFeedback(null);
    setBusyId(suspendTarget.id);
    const res = await updateBusinessStatusAction({
      businessId: suspendTarget.id,
      status: "suspended",
      reason: suspendReason,
    });
    setBusyId(null);
    if (res.ok) {
      setFeedback({
        type: "success",
        message: `${suspendTarget.name} has been suspended and active sessions were revoked.`,
      });
      setSuspendTarget(null);
      setSuspendReason("");
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error ?? "Unable to suspend business." });
    }
  }

  function openSubscriptionModal(biz: SuperAdminBusiness) {
    setSubTarget(biz);
    setSubPlan(biz.subscription_plan);
    setSubStatus(biz.subscription_status);
    setSubExpires(biz.subscription_expires_at ? biz.subscription_expires_at.slice(0, 10) : "");
  }

  async function handleSaveSubscription(e: React.FormEvent) {
    e.preventDefault();
    if (!subTarget) return;
    setFeedback(null);
    setBusyId(subTarget.id);
    const res = await updateBusinessSubscriptionAction({
      businessId: subTarget.id,
      subscription_plan: subPlan,
      subscription_status: subStatus,
      subscription_expires_at: subExpires || null,
    });
    setBusyId(null);
    if (res.ok) {
      setFeedback({
        type: "success",
        message: `Updated subscription for ${subTarget.name} (${subPlan.toUpperCase()} · ${subStatus}).`,
      });
      setSubTarget(null);
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error ?? "Unable to update subscription." });
    }
  }

  const hasActiveFilters = Boolean(
    filters.q || filters.status || filters.plan || filters.subscription_status,
  );

  return (
    <div className="flex flex-col gap-8">
      {/* Platform Metrics */}
      {showMetrics && metricsError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-surface p-4 body-6 text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            <span>{metricsError}</span>
          </span>
          <button
            type="button"
            onClick={() => startTransition(() => router.refresh())}
            className={buttonClasses("secondary", "sm")}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : showMetrics && metrics ? (
        <section aria-label="Platform metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between text-fg-muted">
              <span className="caption-1">Total Businesses</span>
              <Building2 aria-hidden="true" className="size-5 text-accent-strong" />
            </div>
            <p className="mt-2 heading-4 text-fg tabular-nums">{metrics.businesses.total}</p>
            <p className="mt-1 caption-5 text-fg-muted tabular-nums">
              +{metrics.recent_registrations_30d} registered in last 30 days
            </p>
          </div>

          <button
            type="button"
            onClick={() => applyFilters({ status: filters.status === "pending" ? "" : "pending", page: 1 })}
            className="rounded-xl border border-border bg-surface p-5 text-left shadow-sm transition-colors duration-200 hover:bg-surface-muted dark:shadow-none"
          >
            <div className="flex items-center justify-between text-fg-muted">
              <span className="caption-1">Pending Approval</span>
              <Clock aria-hidden="true" className="size-5 text-warning" />
            </div>
            <p className="mt-2 heading-4 text-fg tabular-nums">{metrics.businesses.pending}</p>
            <p className="mt-1 caption-5 text-accent-strong">
              {filters.status === "pending" ? "Showing pending businesses" : "Click to show only these"}
            </p>
          </button>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between text-fg-muted">
              <span className="caption-1">Active Storefronts</span>
              <CheckCircle2 aria-hidden="true" className="size-5 text-success" />
            </div>
            <p className="mt-2 heading-4 text-fg tabular-nums">{metrics.businesses.active}</p>
            <p className="mt-1 caption-5 text-fg-muted tabular-nums">
              {metrics.subscriptions.active} paying &middot; {metrics.subscriptions.trialing} on free trial
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between text-fg-muted">
              <span className="caption-1">Shop Users</span>
              <Users aria-hidden="true" className="size-5 text-accent-strong" />
            </div>
            <p className="mt-2 heading-4 text-fg tabular-nums">{metrics.users.total}</p>
            <p className="mt-1 caption-5 text-fg-muted tabular-nums">
              {metrics.businesses.suspended} suspended &middot; {metrics.subscriptions.past_due} past due
            </p>
          </div>
        </section>
      ) : null}

      {/* Action Feedback */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-destructive/40 bg-surface text-destructive"
              : "border-success/40 bg-surface text-fg"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
            )}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedback(null)}
            className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <section aria-label="Filter businesses" className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="business-search" className="title-4 text-fg">
              Search businesses
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted"
              />
              <input
                id="business-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Business name, email, or city"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-10 pl-10 text-base text-fg placeholder:text-fg-muted focus-visible:outline-3 focus-visible:outline-ring"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput("");
                    applyFilters({ q: "", page: 1 });
                  }}
                  className="absolute top-1/2 right-0.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted hover:text-fg"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
            </div>
          </div>

          <Combobox
            label="Account Status"
            allLabel="All statuses"
            options={STATUS_OPTIONS}
            optionLabels={BUSINESS_STATUS_LABELS}
            value={filters.status ?? ""}
            onChange={(v) => applyFilters({ status: v, page: 1 })}
          />

          <Combobox
            label="Subscription Plan"
            allLabel="All plans"
            options={PLAN_OPTIONS}
            optionLabels={PLAN_NAMES}
            value={filters.plan ?? ""}
            onChange={(v) => applyFilters({ plan: v, page: 1 })}
          />

          <Combobox
            label="Billing Status"
            allLabel="All billing statuses"
            options={SUB_STATUS_OPTIONS}
            optionLabels={SUBSCRIPTION_STATUS_LABELS}
            value={filters.subscription_status ?? ""}
            onChange={(v) => applyFilters({ subscription_status: v, page: 1 })}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <p className="body-6 text-fg-muted tabular-nums">
            {isPending ? "Updating list..." : `${meta.total} registered ${meta.total === 1 ? "business" : "businesses"}`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                applyFilters({ q: "", status: "", plan: "", subscription_status: "", page: 1 });
              }}
              className={buttonClasses("ghost", "sm")}
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Business List */}
      <section aria-label="Registered businesses">
        {businessesError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-10 text-center"
          >
            <AlertCircle aria-hidden="true" className="size-8 text-destructive" />
            <p className="title-3 text-fg">{businessesError}</p>
            <button
              type="button"
              onClick={() => startTransition(() => router.refresh())}
              className={buttonClasses("primary", "sm")}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : businesses.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface p-12 text-center">
            <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
              <Building2 aria-hidden="true" className="size-6" />
            </span>
            <h2 className="title-2 text-fg">No businesses match these filters</h2>
            <p className="max-w-md body-6 text-fg-muted">
              {hasActiveFilters
                ? "Try clearing your search or status filters to see all registered aircon businesses."
                : "New aircon businesses will appear here as soon as owners complete registration."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  applyFilters({ q: "", status: "", plan: "", subscription_status: "", page: 1 });
                }}
                className={buttonClasses("secondary", "sm")}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface shadow-sm lg:block dark:shadow-none">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-muted caption-3 text-fg-muted">
                    <th className="px-4 py-3">Business</th>
                    <th className="px-4 py-3">Owner &amp; Users</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Subscription</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {businesses.map((biz) => {
                    const rowBusy = busyId === biz.id;
                    return (
                      <tr key={biz.id} className="align-top transition-colors hover:bg-surface-muted/50">
                        <td className="px-4 py-4">
                          <div className="flex flex-col gap-0.5">
                            <span className="title-3 font-semibold text-fg">{biz.name}</span>
                            <div className="flex items-center gap-2 caption-5 text-fg-muted">
                              {(biz.status === "active" || biz.status === "pending") && (
                                <Link
                                  href={`/sites/${biz.slug}`}
                                  target="_blank"
                                  className="inline-flex items-center gap-1 text-accent-strong hover:underline"
                                >
                                  <span>Visit</span>
                                  <ExternalLink aria-hidden="true" className="size-3" />
                                </Link>
                              )}
                            </div>
                            {biz.city && (
                              <span className="caption-5 text-fg-muted">
                                {[biz.barangay, biz.city].filter(Boolean).join(", ")}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="body-6 font-medium text-fg">{biz.owner_name ?? "—"}</p>
                          <p className="caption-5 text-fg-muted">{biz.owner_email ?? biz.email ?? "—"}</p>
                          <p className="mt-1 caption-5 text-fg-muted tabular-nums">
                            {biz.user_count} {biz.user_count === 1 ? "user" : "users"}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={biz.status} />
                          {biz.suspension_reason && (
                            <p className="mt-1.5 max-w-48 caption-5 text-destructive">
                              {biz.suspension_reason}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <SubscriptionBadge plan={biz.subscription_plan} status={biz.subscription_status} />
                          {biz.subscription_expires_at && (
                            <p className="mt-1 caption-5 text-fg-muted tabular-nums">
                              Expires {formatDate(biz.subscription_expires_at, timeZone)}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4 body-6 text-fg-muted tabular-nums">
                          {biz.created_at ? formatDate(biz.created_at, timeZone) : "—"}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-2">
                            {(biz.status === "pending" || biz.status === "suspended") && (
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={() => handleQuickApprove(biz)}
                                className={buttonClasses("primary", "sm", "disabled:opacity-60")}
                              >
                                {rowBusy ? (
                                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 aria-hidden="true" className="size-4" />
                                )}
                                <span>{biz.status === "pending" ? "Approve" : "Reactivate"}</span>
                              </button>
                            )}
                            {(biz.status === "active" || biz.status === "pending") && (
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={() => {
                                  setSuspendTarget(biz);
                                  setSuspendReason(biz.suspension_reason ?? "");
                                }}
                                className={buttonClasses("secondary", "sm", "disabled:opacity-60")}
                              >
                                <Ban aria-hidden="true" className="size-4 text-destructive" />
                                <span>Suspend</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => openSubscriptionModal(biz)}
                              className={buttonClasses("secondary", "sm", "disabled:opacity-60")}
                            >
                              <CreditCard aria-hidden="true" className="size-4" />
                              <span>Plan</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Inspect ${biz.name}`}
                              onClick={() => setDetailTarget(biz)}
                              className={buttonClasses("ghost", "sm")}
                            >
                              <Eye aria-hidden="true" className="size-4" />
                              <span>Details</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Cards */}
            <div className="flex flex-col gap-4 lg:hidden">
              {businesses.map((biz) => {
                const rowBusy = busyId === biz.id;
                return (
                  <article
                    key={biz.id}
                    className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="title-3 font-semibold text-fg">{biz.name}</h3>
                      </div>
                      <StatusBadge status={biz.status} />
                    </div>

                    <div className="grid gap-2 border-y border-border py-3 body-6 sm:grid-cols-2">
                      <div>
                        <span className="caption-5 text-fg-muted">Owner</span>
                        <p className="font-medium text-fg">{biz.owner_name ?? "—"}</p>
                        <p className="truncate caption-5 text-fg-muted">{biz.owner_email ?? biz.email ?? "—"}</p>
                      </div>
                      <div>
                        <span className="caption-5 text-fg-muted">Subscription</span>
                        <div className="mt-1">
                          <SubscriptionBadge plan={biz.subscription_plan} status={biz.subscription_status} />
                        </div>
                        <p className="mt-1 caption-5 text-fg-muted tabular-nums">
                          {biz.created_at ? `Joined ${formatDate(biz.created_at, timeZone)}` : ""}
                        </p>
                      </div>
                    </div>

                    {biz.suspension_reason && (
                      <p className="caption-5 text-destructive">Reason: {biz.suspension_reason}</p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {(biz.status === "pending" || biz.status === "suspended") && (
                        <button
                          type="button"
                          disabled={rowBusy}
                          onClick={() => handleQuickApprove(biz)}
                          className={buttonClasses("primary", "sm", "flex-1 disabled:opacity-60")}
                        >
                          <CheckCircle2 aria-hidden="true" className="size-4" />
                          <span>{biz.status === "pending" ? "Approve" : "Reactivate"}</span>
                        </button>
                      )}
                      {(biz.status === "active" || biz.status === "pending") && (
                        <button
                          type="button"
                          disabled={rowBusy}
                          onClick={() => {
                            setSuspendTarget(biz);
                            setSuspendReason(biz.suspension_reason ?? "");
                          }}
                          className={buttonClasses("secondary", "sm", "flex-1 disabled:opacity-60")}
                        >
                          <Ban aria-hidden="true" className="size-4 text-destructive" />
                          <span>Suspend</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => openSubscriptionModal(biz)}
                        className={buttonClasses("secondary", "sm", "flex-1 disabled:opacity-60")}
                      >
                        <CreditCard aria-hidden="true" className="size-4" />
                        <span>Plan</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Inspect ${biz.name}`}
                        onClick={() => setDetailTarget(biz)}
                        className={buttonClasses("ghost", "sm")}
                      >
                        <Eye aria-hidden="true" className="size-4" />
                        <span>Details</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination */}
            {meta.total_pages > 1 && (
              <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <p className="body-6 text-fg-muted tabular-nums">
                  Page {meta.page} of {meta.total_pages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={meta.page <= 1 || isPending}
                    onClick={() => applyFilters({ page: meta.page - 1 })}
                    className={buttonClasses("secondary", "sm", "disabled:opacity-50")}
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={meta.page >= meta.total_pages || isPending}
                    onClick={() => applyFilters({ page: meta.page + 1 })}
                    className={buttonClasses("secondary", "sm", "disabled:opacity-50")}
                  >
                    <span>Next</span>
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </section>

      {/* Suspend Modal */}
      {suspendTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="suspend-modal-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="caption-3 text-destructive">Account Suspension</p>
                <h2 id="suspend-modal-title" className="mt-1 heading-6 text-fg">
                  Suspend {suspendTarget.name}?
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSuspendTarget(null)}
                className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <p className="mt-3 body-6 text-fg-muted">
              Suspending this business hides its public storefront and immediately revokes all active
              admin and staff sessions.
            </p>
            <form onSubmit={handleConfirmSuspend} className="mt-5 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="suspend-reason" className="title-4 text-fg">
                  Suspension reason (optional)
                </label>
                <input
                  id="suspend-reason"
                  type="text"
                  maxLength={255}
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="e.g., Unpaid subscription or policy violation"
                  className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg placeholder:text-fg-muted"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSuspendTarget(null)}
                  className={buttonClasses("secondary", "md")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === suspendTarget.id}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2 button-md text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {busyId === suspendTarget.id ? (
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                  ) : (
                    <Ban aria-hidden="true" className="size-4" />
                  )}
                  <span>Confirm suspend</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subscription Modal */}
      {subTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sub-modal-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="caption-3 text-accent-strong">Subscription Management</p>
                <h2 id="sub-modal-title" className="mt-1 heading-6 text-fg">
                  {subTarget.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSubTarget(null)}
                className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubscription} className="mt-5 flex flex-col gap-4">
              <Combobox
                label="Subscription Plan"
                allLabel="Select a plan"
                options={PLAN_OPTIONS}
                optionLabels={PLAN_NAMES}
                value={subPlan}
                onChange={(v) => {
                  if (v) setSubPlan(v as SubscriptionPlan);
                }}
              />

              <Combobox
                label="Billing Status"
                allLabel="Select a billing status"
                options={SUB_STATUS_OPTIONS}
                optionLabels={SUBSCRIPTION_STATUS_LABELS}
                value={subStatus}
                onChange={(v) => {
                  if (v) setSubStatus(v as SubscriptionStatus);
                }}
              />

              <div className="flex flex-col gap-2">
                <label htmlFor="sub-expires" className="title-4 text-fg">
                  Subscription expires on (optional)
                </label>
                <input
                  id="sub-expires"
                  type="date"
                  value={subExpires}
                  onChange={(e) => setSubExpires(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubTarget(null)}
                  className={buttonClasses("secondary", "md")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === subTarget.id}
                  className={buttonClasses("primary", "md", "disabled:opacity-60")}
                >
                  {busyId === subTarget.id ? (
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                  ) : (
                    <CreditCard aria-hidden="true" className="size-4" />
                  )}
                  <span>Save subscription</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Business Details Modal */}
      {detailTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-modal-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4"
        >
          <div className="w-full max-w-xl rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="caption-3 text-accent-strong">Business Profile</p>
                <h2 id="detail-modal-title" className="mt-1 heading-6 text-fg">
                  {detailTarget.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close details modal"
                onClick={() => setDetailTarget(null)}
                className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <dl className="mt-5 grid gap-4 body-6 sm:grid-cols-2">
              <div>
                <dt className="caption-5 text-fg-muted">Account Status</dt>
                <dd className="mt-1">
                  <StatusBadge status={detailTarget.status} />
                </dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Subscription</dt>
                <dd className="mt-1">
                  <SubscriptionBadge
                    plan={detailTarget.subscription_plan}
                    status={detailTarget.subscription_status}
                  />
                </dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Primary Owner</dt>
                <dd className="mt-0.5 font-medium text-fg">{detailTarget.owner_name ?? "—"}</dd>
                <dd className="caption-5 text-fg-muted">{detailTarget.owner_email ?? "—"}</dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Shop Contact</dt>
                <dd className="mt-0.5 font-medium text-fg">{detailTarget.phone ?? "—"}</dd>
                <dd className="caption-5 text-fg-muted">{detailTarget.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Location</dt>
                <dd className="mt-0.5 text-fg">
                  {[detailTarget.barangay, detailTarget.city, detailTarget.province]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Time Zone, Currency &amp; Team</dt>
                <dd className="mt-0.5 text-fg tabular-nums">
                  {formatTimeZoneLabel(detailTarget.timezone)} &middot; {currencyName(detailTarget.currency)} &middot;{" "}
                  {detailTarget.user_count}{" "}
                  {detailTarget.user_count === 1 ? "user" : "users"}
                </dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Registered</dt>
                <dd className="mt-0.5 text-fg tabular-nums">
                  {detailTarget.created_at ? formatDateTime(detailTarget.created_at, timeZone) : "—"}
                </dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Subscription Expiry</dt>
                <dd className="mt-0.5 text-fg tabular-nums">
                  {detailTarget.subscription_expires_at
                    ? formatDate(detailTarget.subscription_expires_at, timeZone)
                    : "No expiration set"}
                </dd>
              </div>
              {detailTarget.approved_at && (
                <div>
                  <dt className="caption-5 text-fg-muted">Approved</dt>
                  <dd className="mt-0.5 text-fg tabular-nums">
                    {formatDateTime(detailTarget.approved_at, timeZone)}
                  </dd>
                </div>
              )}
              {detailTarget.suspension_reason && (
                <div className="sm:col-span-2">
                  <dt className="caption-5 text-destructive">Suspension Reason</dt>
                  <dd className="mt-0.5 text-destructive">{detailTarget.suspension_reason}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-border pt-4">
              <Link
                href={`/sites/${detailTarget.slug}`}
                target="_blank"
                className={buttonClasses("secondary", "sm")}
              >
                <ExternalLink aria-hidden="true" className="size-4" />
                <span>Open Storefront</span>
              </Link>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const biz = detailTarget;
                    setDetailTarget(null);
                    openSubscriptionModal(biz);
                  }}
                  className={buttonClasses("secondary", "sm")}
                >
                  <CreditCard aria-hidden="true" className="size-4" />
                  <span>Manage Plan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className={buttonClasses("primary", "sm")}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
