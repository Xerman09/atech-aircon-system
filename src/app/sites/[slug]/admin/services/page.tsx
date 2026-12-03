import { ArrowLeft, Snowflake, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { ServiceHistoryView } from "@/components/ServiceHistoryView";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { fetchTenantServiceLogs, type ServiceLogFilters } from "@/lib/services";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function ServicesContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    service_type?: string;
    status?: string;
    pms_due?: string;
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
  if (!isModuleEnabled(modules, "service_history")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.service_history} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: ServiceLogFilters = {
    q: query.q?.trim() || undefined,
    service_type: query.service_type?.trim() || undefined,
    status: query.status?.trim() || undefined,
    pms_due: query.pms_due?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const { items, meta, error } = await fetchTenantServiceLogs(token ?? "", filters);

  const adminUrl = tenantHref(slug, mode, "/admin");
  const customersUrl = tenantHref(slug, mode, "/admin/customers");
  const servicesUrl = tenantHref(slug, mode, "/admin/services");
  const loginUrl = tenantHref(slug, mode, "/admin/login");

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
              <p className="caption-5 text-fg-muted">Service History &amp; PMS Due</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ButtonLink href={customersUrl} variant="secondary" size="sm">
              <Users aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Customers</span>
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
          <p className="caption-3 text-accent-strong">Preventive Maintenance &amp; Logs</p>
          <h1 className="heading-4 text-fg">Service History &amp; Automated PMS Due Filter</h1>
          <p className="body-3 text-fg-muted">
            Track technician work logs, parts and refrigerant used, and filter units with due or overdue Preventive Maintenance Service (PMS).
          </p>
        </section>

        <ServiceHistoryView
          basePath={servicesUrl}
          customersUrl={customersUrl}
          logs={items}
          meta={meta}
          error={error}
          filters={filters}
          timeZone={user.timezone}
        />
      </div>
    </div>
  );
}

export default function TenantServicesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    service_type?: string;
    status?: string;
    pms_due?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ServicesContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
