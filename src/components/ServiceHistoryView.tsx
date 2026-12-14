"use client";

import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Printer,
  RefreshCw,
  Search,
  Snowflake,
  User,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ServiceReportPrintPreview } from "@/components/ServiceReportPrintPreview";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import type { PaginationMeta } from "@/lib/crm";
import { formatDate } from "@/lib/format";
import {
  SERVICE_TYPE_LABELS,
  type PmsDueState,
  type ServiceLog,
  type ServiceLogFilters,
  type ServiceLogStatus,
  type ServiceLogType,
} from "@/lib/services";

const TYPE_OPTIONS: { code: ServiceLogType; label: string }[] = [
  { code: "cleaning", label: "General Cleaning" },
  { code: "pms", label: "Preventive Maintenance (PMS)" },
  { code: "installation", label: "Installation" },
  { code: "repair", label: "Repair / Troubleshooting" },
  { code: "freon_charging", label: "Freon Charging" },
  { code: "inspection", label: "Inspection / Checkup" },
  { code: "dismantling", label: "Dismantling / Pullout" },
  { code: "other", label: "Other Service" },
];

const LABEL_TO_TYPE = new Map(TYPE_OPTIONS.map((o) => [o.label, o.code]));
const TYPE_TO_LABEL = new Map(TYPE_OPTIONS.map((o) => [o.code, o.label]));
const STATUS_OPTIONS: ServiceLogStatus[] = ["completed", "scheduled", "in_progress", "cancelled"];

const PMS_TABS: { value: string; label: string }[] = [
  { value: "", label: "All Service Logs" },
  { value: "due_30d", label: "PMS Due / Overdue (30 Days)" },
  { value: "overdue", label: "Overdue Only" },
  { value: "upcoming", label: "Upcoming Scheduled PMS" },
];

export function PmsDueBadge({
  dueDate,
  state,
  timeZone,
}: {
  dueDate: string | null;
  state: PmsDueState;
  timeZone: string;
}) {
  if (!dueDate) return null;
  if (state === "overdue") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-destructive tabular-nums">
        <AlertTriangle aria-hidden="true" className="size-3.5" />
        <span>PMS Overdue ({formatDate(dueDate, timeZone)})</span>
      </span>
    );
  }
  if (state === "due_soon") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-warning tabular-nums">
        <Clock aria-hidden="true" className="size-3.5" />
        <span>PMS Due Soon ({formatDate(dueDate, timeZone)})</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-success tabular-nums">
      <Calendar aria-hidden="true" className="size-3.5" />
      <span>Next PMS: {formatDate(dueDate, timeZone)}</span>
    </span>
  );
}

export interface ServiceHistoryViewProps {
  basePath: string;
  customersUrl: string;
  businessName?: string;
  logs: ServiceLog[];
  meta: PaginationMeta;
  error: string | null;
  filters: ServiceLogFilters;
  timeZone: string;
}

export function ServiceHistoryView({
  basePath,
  customersUrl,
  businessName = "Aircon Shop",
  logs,
  meta,
  error,
  filters,
  timeZone,
}: ServiceHistoryViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const [previewLog, setPreviewLog] = useState<ServiceLog | null>(null);
  const isFirstRender = useRef(true);

  function buildUrl(next: Partial<ServiceLogFilters>): string {
    const merged: ServiceLogFilters = {
      q: next.q !== undefined ? next.q : (filters.q ?? ""),
      service_type: next.service_type !== undefined ? next.service_type : (filters.service_type ?? ""),
      status: next.status !== undefined ? next.status : (filters.status ?? ""),
      pms_due: next.pms_due !== undefined ? next.pms_due : (filters.pms_due ?? ""),
      page: next.page !== undefined ? next.page : 1,
    };
    const qs = new URLSearchParams();
    if (merged.q) qs.set("q", merged.q);
    if (merged.service_type) qs.set("service_type", merged.service_type);
    if (merged.status) qs.set("status", merged.status);
    if (merged.pms_due) qs.set("pms_due", merged.pms_due);
    if (merged.page && merged.page > 1) qs.set("page", String(merged.page));
    const str = qs.toString();
    return str ? `${basePath}?${str}` : basePath;
  }

  function applyFilters(next: Partial<ServiceLogFilters>) {
    startTransition(() => {
      router.replace(buildUrl(next), { scroll: false });
    });
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (searchInput.trim() !== (filters.q ?? "")) {
        applyFilters({ q: searchInput.trim(), page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const activePmsTab = filters.pms_due ?? "";
  const filterTypeLabel = filters.service_type
    ? (TYPE_TO_LABEL.get(filters.service_type as ServiceLogType) ?? "")
    : "";
  const hasFilters = Boolean(filters.q || filters.service_type || filters.status || filters.pms_due);

  return (
    <div className="flex flex-col gap-6">
      {/* Automated PMS Due Quick-Filter Tabs */}
      <div
        role="group"
        aria-label="Automated PMS Due Filter"
        className="flex flex-wrap items-center gap-2"
      >
        {PMS_TABS.map((tab) => {
          const active = activePmsTab === tab.value;
          return (
            <button
              key={tab.value || "all"}
              type="button"
              aria-pressed={active}
              onClick={() => applyFilters({ pms_due: tab.value, page: 1 })}
              className={buttonClasses(active ? "primary" : "secondary", "sm")}
            >
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <section aria-label="Filter service logs" className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="svc-search" className="title-4 text-fg">
              Search service logs
            </label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted" />
              <input
                id="svc-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Customer, brand, serial, technician, or remarks"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-10 pl-10 text-base text-fg placeholder:text-fg-muted"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput("");
                    applyFilters({ q: "", page: 1 });
                  }}
                  className="absolute top-1/2 right-0.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted hover:text-fg"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
            </div>
          </div>

          <Combobox
            label="Service Type"
            allLabel="All service types"
            options={TYPE_OPTIONS.map((o) => o.label)}
            value={filterTypeLabel}
            onChange={(v) => {
              const code = v ? (LABEL_TO_TYPE.get(v) ?? "") : "";
              applyFilters({ service_type: code, page: 1 });
            }}
          />

          <Combobox
            label="Job Status"
            allLabel="All statuses"
            options={STATUS_OPTIONS}
            value={filters.status ?? ""}
            onChange={(v) => applyFilters({ status: v, page: 1 })}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <p className="body-6 text-fg-muted tabular-nums">
            {isPending ? "Refreshing service logs..." : `${meta.total} service ${meta.total === 1 ? "record" : "records"}`}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                applyFilters({ q: "", service_type: "", status: "", pms_due: "", page: 1 });
              }}
              className={buttonClasses("ghost", "sm")}
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Service Log List */}
      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-10 text-center"
        >
          <AlertCircle aria-hidden="true" className="size-8 text-destructive" />
          <p className="title-3 text-fg">{error}</p>
          <button
            type="button"
            onClick={() => startTransition(() => router.refresh())}
            className={buttonClasses("primary", "sm")}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface p-12 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
            <Wrench aria-hidden="true" className="size-6" />
          </span>
          <h2 className="title-2 text-fg">No service logs found</h2>
          <p className="max-w-md body-6 text-fg-muted">
            {hasFilters
              ? "No service records match your active PMS or search filters."
              : "Log services directly from any customer's AC unit registry to build historical maintenance records and automated PMS reminders."}
          </p>
          <Link href={customersUrl} className={buttonClasses("secondary", "sm")}>
            Open Customer CRM
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {logs.map((log) => (
            <article
              key={log.id}
              className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-primary px-2.5 py-0.5 caption-5 font-semibold text-on-primary">
                      {SERVICE_TYPE_LABELS[log.service_type] ?? log.service_type}
                    </span>
                    <span className="title-3 font-semibold text-fg tabular-nums">
                      {formatDate(log.service_date, timeZone)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-medium capitalize text-fg">
                      <CheckCircle2 aria-hidden="true" className="size-3.5 text-success" />
                      <span>{log.status.replace("_", " ")}</span>
                    </span>
                  </div>
                  <p className="mt-1.5 body-6 text-fg">
                    <strong>{log.customer_name}</strong>{" "}
                    {log.customer_code ? `(${log.customer_code})` : ""} &middot;{" "}
                    <span className="text-fg-muted">
                      {log.unit_brand} {log.unit_model ?? ""}
                      {log.unit_room_location ? ` — ${log.unit_room_location}` : ""}
                    </span>
                  </p>
                </div>

                <PmsDueBadge
                  dueDate={log.next_pms_due_date}
                  state={log.pms_due_state}
                  timeZone={timeZone}
                />
              </div>

              <div className="grid gap-3 border-y border-border py-3 body-6 sm:grid-cols-3">
                <div className="flex items-center gap-2 text-fg">
                  <User aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                  <span>
                    Technician: <strong>{log.technician_name || "Unassigned"}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-fg">
                  <Wrench aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                  <span>Parts: {log.parts_used || "None listed"}</span>
                </div>
                <div className="flex items-center gap-2 text-fg tabular-nums">
                  <Snowflake aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                  <span>
                    Freon:{" "}
                    {log.freon_type || log.freon_used_kg !== null
                      ? `${log.freon_type ?? "Refrigerant"}${log.freon_used_kg !== null ? ` (${log.freon_used_kg} kg)` : ""}`
                      : "None"}
                  </span>
                </div>
              </div>

              {log.remarks && (
                <p className="rounded-lg bg-surface-muted px-3.5 py-2.5 body-6 text-fg">
                  {log.remarks}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewLog(log)}
                  className={buttonClasses("secondary", "sm")}
                >
                  <Printer aria-hidden="true" className="size-3.5 text-accent-strong" />
                  <span>Print Service Report</span>
                </button>
                <Link
                  href={`${customersUrl}/${log.customer_id}`}
                  className={buttonClasses("secondary", "sm")}
                >
                  <span>Open Customer Units</span>
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </article>
          ))}

          {meta.total_pages > 1 && (
            <nav aria-label="Pagination" className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="body-6 text-fg-muted tabular-nums">
                Page {meta.page} of {meta.total_pages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1 || isPending}
                  onClick={() => applyFilters({ page: meta.page - 1 })}
                  className={buttonClasses("secondary", "sm", "disabled:opacity-50")}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.total_pages || isPending}
                  onClick={() => applyFilters({ page: meta.page + 1 })}
                  className={buttonClasses("secondary", "sm", "disabled:opacity-50")}
                >
                  <span>Next</span>
                  <ChevronRight aria-hidden="true" className="size-4" />
                </button>
              </div>
            </nav>
          )}
        </div>
      )}

      {previewLog && (
        <ServiceReportPrintPreview
          log={previewLog}
          businessName={businessName}
          timeZone={timeZone}
          onClose={() => setPreviewLog(null)}
        />
      )}
    </div>
  );
}
