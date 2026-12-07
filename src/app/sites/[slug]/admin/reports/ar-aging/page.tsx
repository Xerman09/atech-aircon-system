import { ArrowLeft, CreditCard, FileSpreadsheet, Snowflake } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArAgingReportView } from "@/components/ArAgingReportView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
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

  const adminUrl = tenantHref(slug, mode, "/admin");
  const invoicesUrl = tenantHref(slug, mode, "/admin/invoices");
  const paymentsUrl = tenantHref(slug, mode, "/admin/payments");
  const arAgingUrl = tenantHref(slug, mode, "/admin/reports/ar-aging");
  const loginUrl = tenantHref(slug, mode, "/admin/login");
  const currency = user.business?.currency ?? "PHP";

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <Snowflake aria-hidden="true" className="size-5 text-accent" />
            </span>
            <div className="min-w-0">
              <p className="truncate title-3 font-semibold text-fg">{user.business?.name ?? slug}</p>
              <p className="caption-5 text-fg-muted">Financial Report &middot; AR Aging</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ButtonLink href={invoicesUrl} variant="secondary" size="sm">
              <FileSpreadsheet aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Invoices</span>
            </ButtonLink>
            <ButtonLink href={paymentsUrl} variant="secondary" size="sm">
              <CreditCard aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">AR Ledger</span>
            </ButtonLink>
            <ButtonLink href={adminUrl} variant="ghost" size="sm">
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Admin Home</span>
            </ButtonLink>
            <SignOutButton redirectTo={loginUrl} />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10 md:px-6">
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
