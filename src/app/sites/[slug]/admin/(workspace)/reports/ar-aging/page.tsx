import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArAgingReportView } from "@/components/ArAgingReportView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { fetchArAgingReport } from "@/lib/reports";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function ArAgingContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ as_of?: string; bracket?: string; q?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "financial_reports")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.financial_reports} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }
  const filters = {
    as_of: query.as_of?.trim() || undefined,
    bracket: query.bracket?.trim() || undefined,
    q: query.q?.trim() || undefined,
  };

  const result = await fetchArAgingReport(token ?? "", filters);

  const arAgingUrl = tenantHref(slug, mode, "/admin/reports/ar-aging");
  const currency = user.business?.currency ?? "PHP";

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-1">
          <p className="caption-3 text-accent-strong">Financial Reports</p>
          <h1 className="heading-4 text-fg">Accounts Receivable (AR) Aging Report</h1>
          <p className="body-3 text-fg-muted">
            Review unpaid customer balances grouped into Current, 1–30 days, 31–60 days, and 60+
            days overdue brackets as of any selected date.
          </p>
        </section>

        <ArAgingReportView
          basePath={arAgingUrl}
          timezone={user.timezone}
          currency={currency}
          data={result.data}
          filters={filters}
          error={result.error}
        />
      </div>
    </div>
  );
}

export default function TenantArAgingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ as_of?: string; bracket?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ArAgingContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
