import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InquiryQueueView } from "@/components/InquiryQueueView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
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

  const inquiriesUrl = tenantHref(slug, mode, "/admin/inquiries");
  const customersUrl = tenantHref(slug, mode, "/admin/customers");

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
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
