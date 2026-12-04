import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Database,
  HardDrive,
  Server,
  ShieldCheck,
} from "lucide-react";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { formatDateTime } from "@/lib/format";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchSuperAdminSystemHealth } from "@/lib/super-admin/health";

async function SystemHealthContent() {
  const [user, token] = await Promise.all([requireSuperAdminSession(), getSessionToken()]);
  const res = await fetchSuperAdminSystemHealth(token ?? "");
  const health = res.data;

  return (
    <>
      <section className="flex flex-col gap-2">
        <p className="caption-3 text-accent-strong">Platform Telemetry</p>
        <h1 className="heading-4 text-fg">System Health &amp; Controls</h1>
        <p className="body-3 text-fg-muted">
          Live API runtime status, database &amp; upload storage diagnostics, and super-admin session profile.
        </p>
      </section>

      {res.error || !health ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-surface p-6 body-6 text-destructive"
        >
          <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
          <span>{res.error ?? "System health telemetry is currently unavailable."}</span>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-label="Runtime status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-fg-muted">
                <span className="caption-1">Overall Status</span>
                <Activity aria-hidden="true" className="size-5 text-success" />
              </div>
              <p className="mt-2 heading-5 uppercase text-fg">{health.status}</p>
              <p className="mt-1 caption-5 text-fg-muted">API v{health.api_version}</p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-fg-muted">
                <span className="caption-1">Database Engine</span>
                <Database aria-hidden="true" className="size-5 text-accent-strong" />
              </div>
              <p className="mt-2 flex items-center gap-2 title-2 font-bold text-fg">
                {health.checks.database ? (
                  <CheckCircle2 aria-hidden="true" className="size-5 text-success" />
                ) : (
                  <AlertCircle aria-hidden="true" className="size-5 text-destructive" />
                )}
                <span>{health.checks.database ? "Connected" : "Degraded"}</span>
              </p>
              <p className="mt-1 caption-5 text-fg-muted">MySQL / MariaDB UTC+8</p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-fg-muted">
                <span className="caption-1">Storage &amp; Uploads</span>
                <HardDrive aria-hidden="true" className="size-5 text-accent-strong" />
              </div>
              <p className="mt-2 flex items-center gap-2 title-2 font-bold text-fg">
                {health.checks.storage_writable ? (
                  <CheckCircle2 aria-hidden="true" className="size-5 text-success" />
                ) : (
                  <AlertCircle aria-hidden="true" className="size-5 text-destructive" />
                )}
                <span>{health.checks.storage_writable ? "Writable" : "Read-only"}</span>
              </p>
              <p className="mt-1 caption-5 text-fg-muted">Tenant logos &amp; receipt vault</p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-fg-muted">
                <span className="caption-1">Runtime</span>
                <Server aria-hidden="true" className="size-5 text-accent-strong" />
              </div>
              <p className="mt-2 title-2 font-bold text-fg tabular-nums">PHP {health.php_version}</p>
              <p className="mt-1 caption-5 uppercase text-fg-muted">{health.app_env}</p>
            </div>
          </section>

          <section aria-label="Platform volume" className="rounded-xl border border-border bg-surface p-6">
            <h2 className="title-1 font-semibold text-fg">Operational Totals</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-surface-muted p-4">
                <dt className="caption-5 text-fg-muted">Active Bearer Sessions</dt>
                <dd className="mt-1 heading-5 text-fg tabular-nums">{health.counts.active_sessions}</dd>
              </div>
              <div className="rounded-lg bg-surface-muted p-4">
                <dt className="caption-5 text-fg-muted">Web Inquiries Logged</dt>
                <dd className="mt-1 heading-5 text-fg tabular-nums">{health.counts.inquiries}</dd>
              </div>
              <div className="rounded-lg bg-surface-muted p-4">
                <dt className="caption-5 text-fg-muted">Invoices Issued</dt>
                <dd className="mt-1 heading-5 text-fg tabular-nums">{health.counts.invoices}</dd>
              </div>
              <div className="rounded-lg bg-surface-muted p-4">
                <dt className="caption-5 text-fg-muted">Hash-Chained Audit Rows</dt>
                <dd className="mt-1 heading-5 text-fg tabular-nums">{health.counts.audit_logs}</dd>
              </div>
            </dl>
          </section>

          <section aria-label="Administrator profile" className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center gap-2.5">
              <ShieldCheck aria-hidden="true" className="size-5 text-accent-strong" />
              <h2 className="title-1 font-semibold text-fg">Active Control-Plane Session</h2>
            </div>
            <dl className="mt-4 grid gap-4 body-6 sm:grid-cols-3">
              <div>
                <dt className="caption-5 text-fg-muted">Administrator</dt>
                <dd className="mt-0.5 font-medium text-fg">{user.full_name}</dd>
                <dd className="caption-5 text-fg-muted">{user.email}</dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">Preferred Timezone</dt>
                <dd className="mt-0.5 font-medium text-fg">{user.timezone}</dd>
                <dd className="caption-5 text-fg-muted">Server default: {health.timezone}</dd>
              </div>
              <div>
                <dt className="caption-5 text-fg-muted">API Server Clock</dt>
                <dd className="mt-0.5 font-medium text-fg tabular-nums">
                  {health.server_time ? formatDateTime(health.server_time, user.timezone) : "—"}
                </dd>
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
