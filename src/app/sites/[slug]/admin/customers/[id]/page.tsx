import { ArrowLeft, Mail, MapPin, Navigation, Phone, Snowflake, Wrench } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CustomerUnitsView } from "@/components/CustomerUnitsView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink, buttonClasses } from "@/components/ui/ButtonLink";
import { buildNavigationUrl } from "@/lib/crm";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";
import { fetchCustomerDetail, fetchCustomerUnits, type UnitFilters } from "@/lib/units";

async function CustomerUnitsContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ q?: string; unit_type?: string; status?: string }>;
}) {
  const [{ slug, id }, query] = await Promise.all([params, searchParams]);
  const customerId = Number.parseInt(id, 10);
  if (!isValidSlug(slug) || !Number.isFinite(customerId) || customerId <= 0) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "ac_registry")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.ac_registry} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }

  const filters: UnitFilters = {
    q: query.q?.trim() || undefined,
    unit_type: query.unit_type?.trim() || undefined,
    status: query.status?.trim() || undefined,
  };

  const [custRes, unitsRes] = await Promise.all([
    fetchCustomerDetail(token ?? "", customerId),
    fetchCustomerUnits(token ?? "", customerId, filters),
  ]);

  if (custRes.notFound || !custRes.customer) {
    notFound();
  }

  const customer = custRes.customer;
  const customersUrl = tenantHref(slug, mode, "/admin/customers");
  const servicesUrl = tenantHref(slug, mode, "/admin/services");
  const detailUrl = tenantHref(slug, mode, `/admin/customers/${customerId}`);
  const loginUrl = tenantHref(slug, mode, "/admin/login");
  const loc = [customer.address_line, customer.barangay, customer.city, customer.province]
    .filter(Boolean)
    .join(", ");
  const hasGeo = customer.latitude !== null && customer.longitude !== null;

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <Snowflake aria-hidden="true" className="size-5 text-accent" />
            </span>
            <div className="min-w-0">
              <p className="truncate title-3 font-semibold text-fg">{customer.full_name}</p>
              <p className="caption-5 text-fg-muted">Customer AC Unit Registry</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ButtonLink href={servicesUrl} variant="secondary" size="sm">
              <Wrench aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">PMS &amp; Service Logs</span>
            </ButtonLink>
            <ButtonLink href={customersUrl} variant="ghost" size="sm">
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">All Customers</span>
            </ButtonLink>
            <SignOutButton redirectTo={loginUrl} />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10 md:px-6">
        {/* Customer Summary Header Card */}
        <section
          aria-label="Customer summary"
          className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none"
        >
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="heading-5 text-fg">{customer.full_name}</h1>
              {customer.customer_code && (
                <span className="rounded-md bg-surface-muted px-2.5 py-0.5 caption-5 font-semibold text-fg tabular-nums">
                  {customer.customer_code}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 body-6 text-fg-muted">
              {customer.phone && (
                <a
                  href={`tel:${customer.phone}`}
                  className="inline-flex items-center gap-1.5 font-medium text-accent-strong hover:underline"
                >
                  <Phone aria-hidden="true" className="size-4" />
                  <span>{customer.phone}</span>
                </a>
              )}
              {customer.email && (
                <a
                  href={`mailto:${customer.email}`}
                  className="inline-flex items-center gap-1.5 hover:underline"
                >
                  <Mail aria-hidden="true" className="size-4" />
                  <span>{customer.email}</span>
                </a>
              )}
              {loc && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="size-4 text-accent-strong" />
                  <span>{loc}</span>
                </span>
              )}
            </div>
          </div>

          {hasGeo && customer.latitude !== null && customer.longitude !== null && (
            <a
              href={buildNavigationUrl(customer.latitude, customer.longitude)}
              target="_blank"
              rel="noreferrer"
              className={buttonClasses("secondary", "sm")}
            >
              <Navigation aria-hidden="true" className="size-4 text-accent-strong" />
              <span>Navigate ({customer.latitude.toFixed(4)}, {customer.longitude.toFixed(4)})</span>
            </a>
          )}
        </section>

        <CustomerUnitsView
          slug={slug}
          customerId={customer.id}
          basePath={detailUrl}
          units={unitsRes.units}
          error={unitsRes.error}
          filters={filters}
          timeZone={user.timezone}
          canDelete={user.role === "business_admin"}
        />
      </div>
    </div>
  );
}

export default function CustomerUnitsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ q?: string; unit_type?: string; status?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CustomerUnitsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
