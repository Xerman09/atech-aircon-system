import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Database,
  HardDrive,
  ShieldCheck,
} from "lucide-react";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { formatDateTime, formatTimeZoneLabel } from "@/lib/format";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchSuperAdminSystemHealth } from "@/lib/super-admin/health";

function StatusLine({ ok, okText, badText }: { ok: boolean; okText: string; badText: string }) {
  return (
    <p className="mt-2 flex items-center gap-2 title-2 font-bold text-fg">
      {ok ? (
        <CheckCircle2 aria-hidden="true" className="size-5 text-success" />
      ) : (
        <AlertCircle aria-hidden="true" className="size-5 text-destructive" />
      )}
      <span>{ok ? okText : badText}</span>
    </p>
  );
}

async function SystemHealthContent() {
  const [user, token] = await Promise.all([requireSuperAdminSession(), getSessionToken()]);
  const res = await fetchSuperAdminSystemHealth(token ?? "");
  const health = res.data;
  const allOk = health ? health.status === "ok" && health.checks.database && health.checks.storage_writable : false;

  return (
    <>
      <section className="flex flex-col gap-2">
        <p className="caption-3 text-accent-strong">Platform Status</p>
        <h1 className="heading-4 text-fg">System Health</h1>
        <p className="body-3 text-fg-muted">
          Check that the platform is running normally, see overall activity totals, and review your account.
        </p>
      </section>

      {res.error || !health ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-surface p-6 body-6 text-destructive"
        >
          <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
          <span>{res.error ?? "System status is not available right now. Please try again in a moment."}</span>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-label="Platform status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-fg-muted">
                <span className="caption-1">Overall Status</span>
                <Activity aria-hidden="true" className={`size-5 ${allOk ? "text-success" : "text-destructive"}`} />
              </div>
              <StatusLine ok={allOk} okText="All systems working" badText="Needs attention" />
              <p className="mt-1 caption-5 text-fg-muted">
                {allOk ? "Businesses can sign in and use the platform." : "Some features may not work. Contact your developer."}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-fg-muted">
                <span className="caption-1">Business Records</span>
                <Database aria-hidden="true" className="size-5 text-accent-strong" />
              </div>
              <StatusLine ok={health.checks.database} okText="Working" badText="Not reachable" />
              <p className="mt-1 caption-5 text-fg-muted">Customers, invoices, and accounts</p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-fg-muted">
                <span className="caption-1">File Uploads</span>
                <HardDrive aria-hidden="true" className="size-5 text-accent-strong" />
              </div>
              <StatusLine ok={health.checks.storage_writable} okText="Working" badText="Cannot save files" />
              <p className="mt-1 caption-5 text-fg-muted">Shop logos and expense receipts</p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-fg-muted">
                <span className="caption-1">Platform Time</span>
                <Clock aria-hidden="true" className="size-5 text-accent-strong" />
              </div>
              <p className="mt-2 title-2 font-bold text-fg tabular-nums">
                {health.server_time ? formatDateTime(health.server_time, user.timezone) : "—"}
              </p>
              <p className="mt-1 caption-5 text-fg-muted">{formatTimeZoneLabel(health.timezone)}</p>
            </div>
          </section>

          <section aria-label="Activity totals" className="rounded-xl border border-border bg-surface p-6">
            <h2 className="title-1 font-semibold text-fg">Activity Totals</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-surface-muted p-4">
                <dt className="caption-5 text-fg-muted">People Signed In</dt>
                <dd className="mt-1 heading-5 text-fg tabular-nums">{health.counts.active_sessions}</dd>
              </div>
              <div className="rounded-lg bg-surface-muted p-4">
                <dt className="caption-5 text-fg-muted">Customer Inquiries</dt>
                <dd className="mt-1 heading-5 text-fg tabular-nums">{health.counts.inquiries}</dd>
              </div>
              <div className="rounded-lg bg-surface-muted p-4">
                <dt className="caption-5 text-fg-muted">Invoices Issued</dt>
                <dd className="mt-1 heading-5 text-fg tabular-nums">{health.counts.invoices}</dd>
              </div>
              <div className="rounded-lg bg-surface-muted p-4">
                <dt className="caption-5 text-fg-muted">Recorded Activities</dt>
                <dd className="mt-1 heading-5 text-fg tabular-nums">{health.counts.audit_logs}</dd>
              </div>
            </dl>
          </section>

          <section aria-label="Your account" className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center gap-2.5">
              <ShieldCheck aria-hidden="true" className="size-5 text-accent-strong" />
              <h2 className="title-1 font-semibold text-fg">Your Account</h2>
            </div>
            <dl className="mt-4 grid gap-4 body-6 sm:grid-cols-2">
              <div>
                <dt className="caption-5 text-fg-muted">Signed in as</dt>
                <dd className="mt-0.5 font-medium text-fg">{user.full_name}</dd>
                <dd className="caption-5 text-fg-muted">{user.email}</dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Your time zone</dt>
                <dd className="mt-0.5 font-medium text-fg">{formatTimeZoneLabel(user.timezone)}</dd>
                <dd className="caption-5 text-fg-muted">Dates and times on these pages use this time zone.</dd>
              </div>
            </dl>
          </section>
        </div>
      )}
    </>
  );
}

export default function SuperAdminSettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SystemHealthContent />
    </Suspense>
  );
}
