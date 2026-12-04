import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SuperAdminAuditLogsView } from "@/components/SuperAdminAuditLogsView";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchSuperAdminAuditLogs, type AuditLogFilters } from "@/lib/super-admin/audit";

async function AuditLogsContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; action?: string; page?: string }>;
}) {
  const [user, token, query] = await Promise.all([
    requireSuperAdminSession(),
    getSessionToken(),
    searchParams,
  ]);

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: AuditLogFilters = {
    q: query.q?.trim() || undefined,
    action: query.action?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const res = await fetchSuperAdminAuditLogs(token ?? "", filters);

  return (
    <>
      <section className="flex flex-col gap-2">
        <p className="caption-3 text-accent-strong">Security &amp; Compliance</p>
        <h1 className="heading-4 text-fg">Platform Audit Logs</h1>
        <p className="body-3 text-fg-muted">
          Tamper-evident chronological activity log across tenant approvals, plan changes, billing updates, and sign-ins.
        </p>
      </section>

      <SuperAdminAuditLogsView
        items={res.items}
        meta={res.meta}
        error={res.error}
        filters={filters}
        timeZone={user.timezone}
      />
    </>
  );
}

export default function SuperAdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; action?: string; page?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AuditLogsContent searchParams={searchParams} />
    </Suspense>
  );
}
