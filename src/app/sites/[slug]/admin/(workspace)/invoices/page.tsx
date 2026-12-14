import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SalesInvoicingView } from "@/components/SalesInvoicingView";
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

  const invoicesUrl = tenantHref(slug, mode, "/admin/invoices");
  const currency = user.business?.currency ?? "PHP";

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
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
          businessName={user.business?.name ?? "Aircon Shop"}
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
