import { ArrowLeft, CreditCard, Snowflake, Users, Wrench } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SalesInvoicingView } from "@/components/SalesInvoicingView";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchAllTenantCustomers } from "@/lib/crm";
import { fetchTenantInvoices, type InvoiceFilters } from "@/lib/invoices";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function InvoicesContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    document_type?: string;
    status?: string;
    customer_id?: string;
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
  if (!isModuleEnabled(modules, "invoicing")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.invoicing} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const parsedCustomerId = Number.parseInt(query.customer_id ?? "0", 10);
  const filters: InvoiceFilters = {
    q: query.q?.trim() || undefined,
    document_type: query.document_type?.trim() || undefined,
    status: query.status?.trim() || undefined,
    customer_id: Number.isFinite(parsedCustomerId) && parsedCustomerId > 0 ? parsedCustomerId : undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const [invoiceResult, customerResult] = await Promise.all([
    fetchTenantInvoices(token ?? "", filters),
    fetchAllTenantCustomers(token ?? ""),
  ]);

  const adminUrl = tenantHref(slug, mode, "/admin");
  const customersUrl = tenantHref(slug, mode, "/admin/customers");
  const servicesUrl = tenantHref(slug, mode, "/admin/services");
  const invoicesUrl = tenantHref(slug, mode, "/admin/invoices");
  const paymentsUrl = tenantHref(slug, mode, "/admin/payments");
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
              <p className="caption-5 text-fg-muted">Sales, Job Orders &amp; Invoicing</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ButtonLink href={paymentsUrl} variant="secondary" size="sm">
              <CreditCard aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">AR Ledger</span>
            </ButtonLink>
            <ButtonLink href={customersUrl} variant="secondary" size="sm">
              <Users aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Customers</span>
            </ButtonLink>
            <ButtonLink href={servicesUrl} variant="secondary" size="sm">
              <Wrench aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Service Logs</span>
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
          <p className="caption-3 text-accent-strong">Billing &amp; Accounts Receivable</p>
          <h1 className="heading-4 text-fg">Sales, Job Orders &amp; Invoicing</h1>
          <p className="body-3 text-fg-muted">
            Create transactional job orders and customer invoices combining AC unit sales, servicing
            labor, and parts to track initial Accounts Receivable (AR) balances.
          </p>
        </section>

        <SalesInvoicingView
          slug={slug}
          basePath={invoicesUrl}
          timezone={user.timezone}
          currency={currency}
          canVoid={user.role === "business_admin" || user.role === "super_admin"}
          invoices={invoiceResult.items}
          meta={invoiceResult.meta}
          summary={invoiceResult.summary}
          customers={customerResult.items}
          filters={filters}
          error={invoiceResult.error}
        />
      </div>
    </div>
  );
}

export default function TenantInvoicesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    document_type?: string;
    status?: string;
    customer_id?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InvoicesContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
