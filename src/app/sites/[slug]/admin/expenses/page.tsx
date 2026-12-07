import { ArrowLeft, CreditCard, FileSpreadsheet, Snowflake } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExpenseTrackerView } from "@/components/ExpenseTrackerView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchTenantExpenses, type ExpenseFilters } from "@/lib/expenses";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function ExpensesContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    category?: string;
    date_from?: string;
    date_to?: string;
    page?: string;
  }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "expense_tracker")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.expense_tracker} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: ExpenseFilters = {
    q: query.q?.trim() || undefined,
    category: query.category?.trim() || undefined,
    date_from: query.date_from?.trim() || undefined,
    date_to: query.date_to?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const result = await fetchTenantExpenses(token ?? "", filters);

  const adminUrl = tenantHref(slug, mode, "/admin");
  const invoicesUrl = tenantHref(slug, mode, "/admin/invoices");
  const paymentsUrl = tenantHref(slug, mode, "/admin/payments");
  const expensesUrl = tenantHref(slug, mode, "/admin/expenses");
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
              <p className="caption-5 text-fg-muted">Expense Tracker &amp; Receipts</p>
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
          <p className="caption-3 text-accent-strong">Cost Control &amp; Operations</p>
          <h1 className="heading-4 text-fg">Expense Tracker &amp; Supplier Receipts</h1>
          <p className="body-3 text-fg-muted">
            Categorize COGS &amp; parts, fuel &amp; field operations, and overhead expenses with
            validated supplier receipt uploads.
          </p>
        </section>

        <ExpenseTrackerView
          slug={slug}
          basePath={expensesUrl}
          timezone={user.timezone}
          currency={currency}
          canDelete={user.role === "business_admin" || user.role === "super_admin"}
          expenses={result.items}
          meta={result.meta}
          summary={result.summary}
          filters={filters}
          error={result.error}
        />
      </div>
    </div>
  );
}

export default function TenantExpensesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    category?: string;
    date_from?: string;
    date_to?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ExpensesContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
