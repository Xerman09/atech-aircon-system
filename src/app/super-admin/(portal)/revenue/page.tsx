import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SuperAdminRevenueView } from "@/components/SuperAdminRevenueView";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchSubscriptionBilling, type SubscriptionBillingFilters } from "@/lib/super-admin/billing";
import { fetchSuperAdminBusinesses } from "@/lib/super-admin/businesses";
import { fetchSuperAdminPlans } from "@/lib/super-admin/plans";
import { fetchSubscriptionDueSoon, parseDueSoonDays } from "@/lib/super-admin/reminders";

async function RevenueContent({
  searchParams,
}: {
  searchParams: Promise<{
    date_from?: string;
    date_to?: string;
    status?: string;
    q?: string;
    page?: string;
    due_days?: string;
  }>;
}) {
  const [user, token, query] = await Promise.all([
    requireSuperAdminSession(),
    getSessionToken(),
    searchParams,
  ]);

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: SubscriptionBillingFilters = {
    date_from: query.date_from?.trim() || undefined,
    date_to: query.date_to?.trim() || undefined,
    status: query.status?.trim() || undefined,
    q: query.q?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const dueDays = parseDueSoonDays(query.due_days);
  const authToken = token ?? "";
  const [billingRes, bizRes, plansRes, dueSoonRes] = await Promise.all([
    fetchSubscriptionBilling(authToken, filters),
    fetchSuperAdminBusinesses(authToken, { q: filters.q, page: 1, per_page: 50 }),
    fetchSuperAdminPlans(authToken),
    fetchSubscriptionDueSoon(authToken, dueDays),
  ]);

  return (
    <>
      <section className="flex flex-col gap-2">
        <p className="caption-3 text-accent-strong">Subscription Billing &amp; Collections</p>
        <h1 className="heading-4 text-fg">Revenue Profit Logs &amp; Unpaid Clients</h1>
        <p className="body-3 text-fg-muted">
          Track collected SaaS subscription fee profits, rank client aircon shops with overdue or unpaid balances, remind shops whose bills are coming due, issue bills, and record payments.
        </p>
      </section>

      <SuperAdminRevenueView
        data={billingRes.data}
        meta={billingRes.meta}
        error={billingRes.error}
        filters={filters}
        businesses={bizRes.items}
        plans={plansRes.data?.plans ?? []}
        timeZone={user.timezone}
        dueSoon={dueSoonRes}
        dueDays={dueDays}
        initialTab={query.due_days ? "due" : "unpaid"}
      />
    </>
  );
}

export default function SuperAdminRevenuePage({
  searchParams,
}: {
  searchParams: Promise<{
    date_from?: string;
    date_to?: string;
    status?: string;
    q?: string;
    page?: string;
    due_days?: string;
  }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RevenueContent searchParams={searchParams} />
    </Suspense>
  );
}
