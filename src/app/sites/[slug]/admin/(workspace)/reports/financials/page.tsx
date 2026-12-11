import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FinancialReportsView } from "@/components/FinancialReportsView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { type AccountingBasis, fetchFinancialReport } from "@/lib/reports";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function FinancialsContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date_from?: string; date_to?: string; basis?: string }>;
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
  const basis: AccountingBasis = query.basis === "cash" ? "cash" : "accrual";
  const filters = {
    date_from: query.date_from?.trim() || undefined,
    date_to: query.date_to?.trim() || undefined,
    basis,
  };

  const result = await fetchFinancialReport(token ?? "", filters);

  const financialsUrl = tenantHref(slug, mode, "/admin/reports/financials");
  const currency = user.business?.currency ?? "PHP";

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-1">
          <p className="caption-3 text-accent-strong">Financial Reports</p>
          <h1 className="heading-4 text-fg">Sales, Expense &amp; Net Income (P&amp;L)</h1>
          <p className="body-3 text-fg-muted">
            Analyze AC unit sales vs. servicing revenue, categorized expenses, and Profit &amp; Loss
            with an interactive Cash Basis vs. Accrual Basis toggle.
          </p>
        </section>

        <FinancialReportsView
          basePath={financialsUrl}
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

export default function TenantFinancialReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date_from?: string; date_to?: string; basis?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FinancialsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
