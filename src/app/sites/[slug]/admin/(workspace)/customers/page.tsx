import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CustomerCrmView } from "@/components/CustomerCrmView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { fetchTenantCustomers, type CustomerFilters } from "@/lib/crm";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function CustomersContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; geotagged?: string; page?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "customer_crm")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.customer_crm} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: CustomerFilters = {
    q: query.q?.trim() || undefined,
    geotagged: query.geotagged === "1" || query.geotagged === "0" ? query.geotagged : undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const { items, meta, error } = await fetchTenantCustomers(token ?? "", filters);

  const customersUrl = tenantHref(slug, mode, "/admin/customers");

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-1">
          <p className="caption-3 text-accent-strong">Field Operations CRM</p>
          <h1 className="heading-4 text-fg">Customers &amp; Service Geotagging</h1>
          <p className="body-3 text-fg-muted">
            Register customers, pin service locations on OpenStreetMap, and launch turn-by-turn navigation for field technicians.
          </p>
        </section>

        <CustomerCrmView
          slug={slug}
          basePath={customersUrl}
          customers={items}
          meta={meta}
          error={error}
          filters={filters}
          timeZone={user.timezone}
          businessName={user.business?.name ?? "Aircon Shop"}
          defaultSignatoryName={user.full_name}
          currency={user.business?.currency ?? "PHP"}
        />
      </div>
    </div>
  );
}

export default function TenantCustomersPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; geotagged?: string; page?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CustomersContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
