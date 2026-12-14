import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { QuotationsView } from "@/components/QuotationsView";
import { fetchTenantCustomers } from "@/lib/crm";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { fetchTenantQuotations, type QuotationFilters } from "@/lib/quotations";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function QuotationsContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "invoicing")) {
    return (
      <ModuleLockedNotice
        moduleLabel={MODULE_LABELS.invoicing}
        adminUrl={tenantHref(slug, mode, "/admin")}
      />
    );
  }

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: QuotationFilters = {
    q: query.q?.trim() || undefined,
    status: query.status?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const [quotesRes, customersRes] = await Promise.all([
    fetchTenantQuotations(token ?? "", filters),
    fetchTenantCustomers(token ?? "", { page: 1 }),
  ]);

  const basePath = tenantHref(slug, mode, "/admin/quotations");
  const invoicesPath = tenantHref(slug, mode, "/admin/invoices");
  const currency = user.business?.currency ?? "PHP";

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-1">
          <p className="caption-3 text-accent-strong">Proposals &amp; Preventive Maintenance Quotes</p>
          <h1 className="heading-4 text-fg">AC Maintenance Quotations</h1>
          <p className="body-3 text-fg-muted">
            Prepare itemized aircon cleaning &amp; maintenance proposals with service rate tables,
            inclusions, terms &amp; conditions, printable PDF layout, and 1-click conversion to invoices.
          </p>
        </section>

        <QuotationsView
          slug={slug}
          basePath={basePath}
          invoicesPath={invoicesPath}
          businessName={user.business?.name ?? "Aircon Shop"}
          businessAddress={null}
          businessPhone={null}
          businessEmail={null}
          defaultSignatoryName={user.full_name}
          timezone={user.timezone}
          currency={currency}
          canDelete={user.role === "business_admin" || user.role === "super_admin"}
          quotations={quotesRes.items}
          customers={customersRes.items}
          meta={quotesRes.meta}
          summary={quotesRes.summary}
          filters={filters}
          error={quotesRes.error}
        />
      </div>
    </div>
  );
}

export default function TenantQuotationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <QuotationsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
