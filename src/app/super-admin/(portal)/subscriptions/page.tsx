import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SuperAdminDashboard } from "@/components/SuperAdminDashboard";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchSuperAdminBusinesses, type BusinessFilters } from "@/lib/super-admin/businesses";
import { fetchPlatformMetrics } from "@/lib/super-admin/metrics";

async function SubscriptionsContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    plan?: string;
    subscription_status?: string;
    page?: string;
  }>;
}) {
  const [user, token, query] = await Promise.all([
    requireSuperAdminSession(),
    getSessionToken(),
    searchParams,
  ]);

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: BusinessFilters = {
    q: query.q?.trim() || undefined,
    status: query.status?.trim() || undefined,
    plan: query.plan?.trim() || undefined,
    subscription_status: query.subscription_status?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const [metricsRes, bizRes] = await Promise.all([
    fetchPlatformMetrics(token ?? ""),
    fetchSuperAdminBusinesses(token ?? "", filters),
  ]);

  const metrics = metricsRes.data;
  const billingTabs = [
    { label: "All Billing", value: "" },
    { label: `Free Trial (${metrics?.subscriptions.trialing ?? 0})`, value: "trialing" },
    { label: `Active (${metrics?.subscriptions.active ?? 0})`, value: "active" },
    { label: `Past Due (${metrics?.subscriptions.past_due ?? 0})`, value: "past_due" },
    { label: `Expired (${metrics?.subscriptions.expired ?? 0})`, value: "expired" },
    { label: `Cancelled (${metrics?.subscriptions.cancelled ?? 0})`, value: "cancelled" },
  ];

  const tierCards = [
    { key: "free", label: "Free", count: metrics?.plans.free ?? 0 },
    { key: "starter", label: "Starter", count: metrics?.plans.starter ?? 0 },
    { key: "pro", label: "Pro", count: metrics?.plans.pro ?? 0 },
    { key: "enterprise", label: "Enterprise", count: metrics?.plans.enterprise ?? 0 },
  ];

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="caption-3 text-accent-strong">Billing &amp; Plans</p>
          <h1 className="mt-1 heading-4 text-fg">Subscriptions &amp; Renewals</h1>
          <p className="mt-1 body-3 text-fg-muted">
            Monitor active plans, expiring trials, past-due accounts, and change subscription plans.
          </p>
        </div>

        <nav aria-label="Billing status tabs" className="flex flex-wrap gap-2">
          {billingTabs.map((tab) => {
            const active = (filters.subscription_status ?? "") === tab.value;
            const href = tab.value
              ? `/super-admin/subscriptions?subscription_status=${tab.value}`
              : "/super-admin/subscriptions";
            return (
              <Link
                key={tab.label}
                href={href}
                className={`inline-flex min-h-10 items-center rounded-lg border px-3 py-1.5 caption-5 font-semibold transition-colors ${
                  active
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border bg-surface text-fg-muted hover:bg-surface-muted hover:text-fg"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </section>

      {metrics && (
        <section aria-label="Businesses per plan" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tierCards.map((tier) => {
            const activePlan = filters.plan === tier.key;
            return (
              <Link
                key={tier.key}
                href={
                  activePlan
                    ? "/super-admin/subscriptions"
                    : `/super-admin/subscriptions?plan=${tier.key}`
                }
                className={`rounded-xl border p-5 transition-colors ${
                  activePlan
                    ? "border-accent bg-surface-muted"
                    : "border-border bg-surface hover:bg-surface-muted"
                }`}
              >
                <p className="caption-3 uppercase text-accent-strong">{tier.label} Plan</p>
                <p className="mt-2 heading-4 text-fg tabular-nums">{tier.count}</p>
                <p className="mt-1 caption-5 text-fg-muted">
                  {activePlan ? "Showing this plan only" : "Click to show these businesses"}
                </p>
              </Link>
            );
          })}
        </section>
      )}

      <SuperAdminDashboard
        metrics={metrics}
        metricsError={metricsRes.error}
        businesses={bizRes.items}
        meta={bizRes.meta}
        businessesError={bizRes.error}
        filters={filters}
        timeZone={user.timezone}
        basePath="/super-admin/subscriptions"
        showMetrics={false}
      />
    </>
  );
}

export default function SuperAdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    plan?: string;
    subscription_status?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SubscriptionsContent searchParams={searchParams} />
    </Suspense>
  );
}
