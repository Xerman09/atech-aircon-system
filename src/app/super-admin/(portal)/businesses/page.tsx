import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SuperAdminDashboard } from "@/components/SuperAdminDashboard";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchSuperAdminBusinesses, type BusinessFilters } from "@/lib/super-admin/businesses";
import { fetchPlatformMetrics } from "@/lib/super-admin/metrics";

async function BusinessesDirectoryContent({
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

  const statusTabs = [
    { label: "All", value: "" },
    { label: `Pending (${metricsRes.data?.businesses.pending ?? 0})`, value: "pending" },
    { label: `Active (${metricsRes.data?.businesses.active ?? 0})`, value: "active" },
    { label: `Suspended (${metricsRes.data?.businesses.suspended ?? 0})`, value: "suspended" },
    { label: `Closed (${metricsRes.data?.businesses.closed ?? 0})`, value: "closed" },
  ];

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="caption-3 text-accent-strong">Tenant Directory</p>
          <h1 className="mt-1 heading-4 text-fg">Registered Businesses</h1>
          <p className="mt-1 body-3 text-fg-muted">
            Inspect tenant details, approve new shops, and manage account lifecycle actions.
          </p>
        </div>

        <nav aria-label="Business status filter tabs" className="flex flex-wrap gap-2">
          {statusTabs.map((tab) => {
            const active = (filters.status ?? "") === tab.value;
            const href = tab.value
              ? `/super-admin/businesses?status=${tab.value}`
              : "/super-admin/businesses";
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

      <SuperAdminDashboard
        metrics={metricsRes.data}
        metricsError={metricsRes.error}
        businesses={bizRes.items}
        meta={bizRes.meta}
        businessesError={bizRes.error}
        filters={filters}
        timeZone={user.timezone}
        basePath="/super-admin/businesses"
        showMetrics={false}
      />
    </>
  );
}

export default function SuperAdminBusinessesPage({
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
      <BusinessesDirectoryContent searchParams={searchParams} />
    </Suspense>
  );
}
