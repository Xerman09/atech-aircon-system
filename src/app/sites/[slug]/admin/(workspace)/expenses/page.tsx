import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExpenseTrackerView } from "@/components/ExpenseTrackerView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { fetchBankAccounts } from "@/lib/bank-accounts";
import { fetchChartOfAccounts } from "@/lib/coa";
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
    payment_method?: string;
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
    payment_method: query.payment_method?.trim() || undefined,
    date_from: query.date_from?.trim() || undefined,
    date_to: query.date_to?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const [result, coaRes, bankRes] = await Promise.all([
    fetchTenantExpenses(token ?? "", filters),
    isModuleEnabled(modules, "chart_of_accounts")
      ? fetchChartOfAccounts(token ?? "", {})
      : Promise.resolve({ data: null, error: null }),
    fetchBankAccounts(token ?? ""),
  ]);
  const coaAccounts = (coaRes.data?.accounts ?? []).filter((acc) => acc.is_active);

  const expensesUrl = tenantHref(slug, mode, "/admin/expenses");
  const currency = user.business?.currency ?? "PHP";

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-1">
          <p className="caption-3 text-accent-strong">Cost Control &amp; Operations</p>
          <h1 className="heading-4 text-fg">Expense Tracker &amp; Supplier Receipts</h1>
          <p className="body-3 text-fg-muted">
            Categorize COGS &amp; parts, fuel &amp; field operations, and overhead expenses with
            Chart of Accounts (GL) mapping, payment method tracking, and supplier receipt uploads.
          </p>
        </section>

        <ExpenseTrackerView
          slug={slug}
          basePath={expensesUrl}
          timezone={user.timezone}
          currency={currency}
          canDelete={user.role === "business_admin" || user.role === "super_admin"}
          expenses={result.items}
          coaAccounts={coaAccounts}
          bankAccounts={bankRes.data}
          bankAccountsUrl={tenantHref(slug, mode, "/admin/bank-accounts")}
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
    payment_method?: string;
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
