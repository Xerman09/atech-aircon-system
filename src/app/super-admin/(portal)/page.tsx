import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SuperAdminDashboard } from "@/components/SuperAdminDashboard";
import { formatDateTime } from "@/lib/format";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchSuperAdminBusinesses, type BusinessFilters } from "@/lib/super-admin/businesses";
import { fetchPlatformMetrics } from "@/lib/super-admin/metrics";

async function SuperAdminContent({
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

  return (
    <>
      <section className="flex flex-col gap-2">
        <p className="caption-3 text-accent-strong">Platform Command Center</p>
        <h1 className="heading-4 text-fg">Registered Businesses &amp; Platform Metrics</h1>
        <p className="body-3 text-fg-muted">
          Signed in as <span className="font-medium text-fg">{user.full_name}</span> ({user.email})
          {user.last_login_at ? ` • Last sign in: ${formatDateTime(user.last_login_at, user.timezone)}` : ""}
        </p>
      </section>

      <SuperAdminDashboard
        metrics={metricsRes.data}
        metricsError={metricsRes.error}
        businesses={bizRes.items}
        meta={bizRes.meta}
        businessesError={bizRes.error}
        filters={filters}
        timeZone={user.timezone}
      />
    </>
  );
}

export default function SuperAdminPage({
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
      <SuperAdminContent searchParams={searchParams} />
    </Suspense>
  );
}
