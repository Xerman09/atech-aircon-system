import { ArrowLeft, Snowflake, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InquiryQueueView } from "@/components/InquiryQueueView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchTenantInquiries, type InquiryFilters } from "@/lib/crm";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function InquiriesContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; status?: string; service_type?: string; page?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "inquiry_queue")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.inquiry_queue} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: InquiryFilters = {
    q: query.q?.trim() || undefined,
    status: query.status?.trim() || undefined,
    service_type: query.service_type?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const { items, meta, error } = await fetchTenantInquiries(token ?? "", filters);

  const adminUrl = tenantHref(slug, mode, "/admin");
  const inquiriesUrl = tenantHref(slug, mode, "/admin/inquiries");
  const customersUrl = tenantHref(slug, mode, "/admin/customers");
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
              <p className="caption-5 text-fg-muted">Web Inquiry Queue</p>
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
          <p className="caption-3 text-accent-strong">Lead Management</p>
          <h1 className="heading-4 text-fg">Web Inquiry Queue</h1>
          <p className="body-3 text-fg-muted">
            Review booking requests from your public storefront and convert qualified leads into customers in one click.
          </p>
        </section>

        <InquiryQueueView
          slug={slug}
          basePath={inquiriesUrl}
          customersUrl={customersUrl}
          inquiries={items}
          meta={meta}
          error={error}
          filters={filters}
          timeZone={user.timezone}
        />
      </div>
    </div>
  );
}

export default function TenantInquiriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; status?: string; service_type?: string; page?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InquiriesContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
