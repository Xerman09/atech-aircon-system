"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Inbox,
  MapPin,
  Receipt,
  RefreshCw,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CustomerPinsMap } from "@/components/CustomerPinsMap";
import { buildNavigationUrl } from "@/lib/crm";
import type { TenantDashboardData } from "@/lib/dashboard";
import { formatDate, formatMoney } from "@/lib/format";

export interface TenantDashboardViewProps {
  data: TenantDashboardData | null;
  error: string | null;
  timezone: string;
  currency: string;
  links: {
    inquiries: string;
    customers: string;
    services: string;
    invoices: string;
    payments: string;
    expenses: string;
  };
}

export function TenantDashboardView({
  data,
  error,
  timezone,
  currency,
  links,
}: TenantDashboardViewProps) {
  const router = useRouter();

  if (error || !data) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/40 bg-surface p-8 text-center"
      >
        <AlertCircle aria-hidden="true" className="size-8 text-danger" />
        <p className="title-3 font-semibold text-fg">Unable to load command center metrics</p>
        <p className="body-6 text-fg-muted">{error ?? "Unexpected empty dashboard payload."}</p>
        <button
          type="button"
          onClick={() => router.refresh()}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const { kpis } = data;

  return (
    <div className="flex flex-col gap-8">
      {/* Primary KPI Grid */}
      <section aria-label="Operational and financial KPIs" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href={links.services}
          className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:bg-surface-muted dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Today&apos;s Scheduled Jobs</span>
            <CalendarClock aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">{kpis.today_jobs_count}</p>
          <p className="mt-1 caption-5 text-fg-muted">As of {formatDate(data.as_of_date, timezone)}</p>
        </Link>

        <Link
          href={links.inquiries}
          className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:bg-surface-muted dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Pending Web Inquiries</span>
            <Inbox aria-hidden="true" className="size-4 text-warning" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {kpis.pending_inquiries_count}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Awaiting follow-up or conversion</p>
        </Link>

        <Link
          href={`${links.services}?pms_due=due_30d`}
          className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:bg-surface-muted dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Due / Overdue PMS (30d)</span>
            <Wrench aria-hidden="true" className="size-4 text-danger" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">{kpis.due_pms_count}</p>
          <p className="mt-1 caption-5 text-fg-muted">Units due for preventive maintenance</p>
        </Link>

        <Link
          href={links.invoices}
          className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:bg-surface-muted dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Outstanding AR Balance</span>
            <Wallet aria-hidden="true" className="size-4 text-warning" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(kpis.outstanding_ar_balance, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Unpaid customer receivables</p>
        </Link>

        <Link
          href={links.invoices}
          className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:bg-surface-muted dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Month Sales Billed</span>
            <FileSpreadsheet aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 title-1 font-bold tabular-nums text-fg">
            {formatMoney(kpis.month_sales_billed, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Issued bills this month</p>
        </Link>

        <Link
          href={links.payments}
          className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:bg-surface-muted dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Month Collections</span>
            <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
          </div>
          <p className="mt-2 title-1 font-bold tabular-nums text-success">
            {formatMoney(kpis.month_collections, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Posted payments this month</p>
        </Link>

        <Link
          href={links.expenses}
          className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:bg-surface-muted dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Month Expenses</span>
            <Receipt aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 title-1 font-bold tabular-nums text-fg">
            {formatMoney(kpis.month_expenses, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">COGS, fuel &amp; overhead</p>
        </Link>

        <Link
          href={links.customers}
          className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:bg-surface-muted dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Customers &amp; AC Units</span>
            <Users aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 title-1 font-bold tabular-nums text-fg">
            {kpis.total_customers} / {kpis.total_units}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">CRM accounts / registered units</p>
        </Link>
      </section>

      {/* Live Operational Queues */}
      <section aria-label="Operational queues" className="grid gap-6 lg:grid-cols-3">
        {/* Today's Scheduled Jobs */}
        <div className="flex flex-col rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="title-3 font-semibold text-fg">Today&apos;s Scheduled Jobs</h2>
            <Link
              href={links.services}
              className="inline-flex items-center gap-1 caption-5 font-semibold text-accent-strong hover:underline"
            >
              <span>All Logs</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
          {data.today_jobs.length === 0 ? (
            <p className="py-6 text-center body-6 text-fg-muted">
              No service jobs scheduled for today.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.today_jobs.map((job) => (
                <li key={job.id} className="py-3 body-6">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-fg">{job.customer_name}</p>
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 caption-5 font-medium text-fg">
                      {job.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="caption-5 text-fg-muted">
                    {job.unit_brand} {job.unit_model ?? ""} &middot; {job.service_type}
                    {job.technician_name ? ` • Tech: ${job.technician_name}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pending Web Inquiries */}
        <div className="flex flex-col rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="title-3 font-semibold text-fg">Pending Web Inquiries</h2>
            <Link
              href={links.inquiries}
              className="inline-flex items-center gap-1 caption-5 font-semibold text-accent-strong hover:underline"
            >
              <span>Queue</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
          {data.pending_inquiries.length === 0 ? (
            <p className="py-6 text-center body-6 text-fg-muted">
              No pending web inquiries right now.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.pending_inquiries.map((inq) => (
                <li key={inq.id} className="py-3 body-6">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-fg">{inq.full_name}</p>
                    <span className="rounded-full bg-warning/15 px-2 py-0.5 caption-5 font-semibold text-warning">
                      {inq.status}
                    </span>
                  </div>
                  <p className="caption-5 text-fg-muted">
                    {inq.service_type} &middot; {inq.phone}
                    {inq.city ? ` • ${inq.city}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Due PMS Reminders */}
        <div className="flex flex-col rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="title-3 font-semibold text-fg">Due PMS Reminders</h2>
            <Link
              href={`${links.services}?pms_due=due_30d`}
              className="inline-flex items-center gap-1 caption-5 font-semibold text-accent-strong hover:underline"
            >
              <span>Filter PMS</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
          {data.due_pms.length === 0 ? (
            <p className="py-6 text-center body-6 text-fg-muted">
              No AC units due for PMS within the next 30 days.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.due_pms.map((pms) => (
                <li key={pms.id} className="py-3 body-6">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-fg">{pms.customer_name}</p>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 caption-5 font-semibold ${
                        pms.pms_due_state === "overdue"
                          ? "bg-danger/15 text-danger"
                          : "bg-warning/15 text-warning"
                      }`}
                    >
                      <AlertTriangle aria-hidden="true" className="size-3" />
                      <span>
                        {pms.pms_due_state === "overdue" ? "Overdue" : "Due"}{" "}
                        {formatDate(pms.next_pms_due_date, timezone)}
                      </span>
                    </span>
                  </div>
                  <p className="caption-5 text-fg-muted">
                    {pms.unit_brand} {pms.unit_model ?? ""}
                    {pms.unit_room_location ? ` (${pms.unit_room_location})` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* OpenStreetMap Geotagged Customer Pins */}
      <section
        aria-label="Geotagged customer pins map"
        className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="title-2 font-semibold text-fg">Geotagged Customer Service Map</h2>
            <p className="caption-5 text-fg-muted">
              {data.geotagged_customers.length} geotagged{" "}
              {data.geotagged_customers.length === 1 ? "customer" : "customers"} plotted on
              OpenStreetMap.
            </p>
          </div>
          <Link
            href={links.customers}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 caption-5 font-semibold text-fg hover:bg-surface-muted"
          >
            <MapPin aria-hidden="true" className="size-3.5 text-accent-strong" />
            <span>Manage CRM Pins</span>
          </Link>
        </div>

        <CustomerPinsMap pins={data.geotagged_customers} />

        {data.geotagged_customers.length > 0 && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.geotagged_customers.slice(0, 6).map((pin) => (
              <div
                key={pin.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted/40 px-3 py-2 body-6"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-fg">{pin.full_name}</p>
                  <p className="truncate caption-5 text-fg-muted">
                    {[pin.barangay, pin.city].filter(Boolean).join(", ") || "Pinned"} &middot;{" "}
                    {pin.unit_count} {pin.unit_count === 1 ? "unit" : "units"}
                  </p>
                </div>
                <a
                  href={buildNavigationUrl(pin.latitude, pin.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 caption-5 font-semibold text-accent-strong hover:bg-surface-muted"
                >
                  <span>Route</span>
                  <ExternalLink aria-hidden="true" className="size-3" />
                </a>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
