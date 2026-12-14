import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChartOfAccountsView } from "@/components/ChartOfAccountsView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { fetchChartOfAccounts } from "@/lib/coa";
import { fetchTenantModules, isModuleEnabled } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function CoaContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    notFound();
  }

  const [mode, sp] = await Promise.all([getRoutingMode(), searchParams]);
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const adminUrl = tenantHref(slug, mode, "/admin");
  const basePath = tenantHref(slug, mode, "/admin/chart-of-accounts");

  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "chart_of_accounts")) {
    return <ModuleLockedNotice moduleLabel="Chart of accounts" adminUrl={adminUrl} />;
  }

  const filters = {
    q: typeof sp.q === "string" ? sp.q.trim() : "",
    type: typeof sp.type === "string" ? sp.type.trim() : "",
  };
  const { data, error } = await fetchChartOfAccounts(token ?? "", filters);

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-1">
          <p className="caption-3 text-accent-strong">Accounting &amp; General Ledger</p>
          <h1 className="heading-4 text-fg">Chart of Accounts (Aircon Business GL)</h1>
          <p className="body-3 text-fg-muted">
            Pre-configured Philippine HVAC sales &amp; servicing accounts across Assets, Liabilities, Equity, Revenue,
            COGS, and Operating Expenses.
          </p>
        </section>

        <ChartOfAccountsView
          slug={slug}
          basePath={basePath}
          isAdmin={user.role === "business_admin"}
          accounts={data?.accounts ?? []}
          summary={
            data?.summary ?? {
              total: 0,
              by_type: { asset: 0, liability: 0, equity: 0, revenue: 0, cogs: 0, expense: 0 },
            }
          }
          filters={filters}
          error={error}
        />
      </div>
    </div>
  );
}

export default function ChartOfAccountsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CoaContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
