"use client";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ScrollText,
  Search,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { formatDateTime } from "@/lib/format";
import type { AuditLogFilters, AuditLogItem, AuditLogsMeta } from "@/lib/super-admin/audit";

export interface SuperAdminAuditLogsViewProps {
  items: AuditLogItem[];
  meta: AuditLogsMeta;
  error: string | null;
  filters: AuditLogFilters;
  timeZone: string;
}

export function SuperAdminAuditLogsView({
  items,
  meta,
  error,
  filters,
  timeZone,
}: SuperAdminAuditLogsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const isFirstRender = useRef(true);

  function buildUrl(next: Partial<AuditLogFilters>): string {
    const merged: AuditLogFilters = {
      q: next.q !== undefined ? next.q : (filters.q ?? ""),
      action: next.action !== undefined ? next.action : (filters.action ?? ""),
      page: next.page !== undefined ? next.page : 1,
    };
    const qs = new URLSearchParams();
    if (merged.q) qs.set("q", merged.q);
    if (merged.action) qs.set("action", merged.action);
    if (merged.page && merged.page > 1) qs.set("page", String(merged.page));
    const str = qs.toString();
    return str ? `/super-admin/audit-logs?${str}` : "/super-admin/audit-logs";
  }

  function applyFilters(next: Partial<AuditLogFilters>) {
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

  const hasFilters = Boolean(filters.q || filters.action);

  return (
    <div className="flex flex-col gap-6">
      {/* Search & Filter Controls */}
      <section aria-label="Filter audit logs" className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="audit-search" className="title-4 text-fg">
              Search audit events
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted"
              />
              <input
                id="audit-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Action, business name, actor email, or request ID"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-10 pl-10 text-base text-fg placeholder:text-fg-muted focus-visible:outline-3 focus-visible:outline-ring"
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
            label="Event Action"
            allLabel="All event actions"
            options={meta.actions}
            value={filters.action ?? ""}
            onChange={(v) => applyFilters({ action: v, page: 1 })}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <p className="body-6 text-fg-muted tabular-nums">
            {isPending ? "Updating audit log feed..." : `${meta.total} recorded audit ${meta.total === 1 ? "event" : "events"}`}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                applyFilters({ q: "", action: "", page: 1 });
              }}
              className="caption-5 font-semibold text-accent-strong hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-surface p-6 body-6 text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => startTransition(() => router.refresh())}
            className={buttonClasses("secondary", "sm")}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface p-10 text-center">
          <ScrollText aria-hidden="true" className="size-8 text-accent-strong" />
          <p className="title-3 font-semibold text-fg">
            {hasFilters ? "No audit events match your filters" : "No audit events recorded yet"}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface shadow-sm lg:block dark:shadow-none">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border bg-surface-muted caption-3 text-fg-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Target &amp; Request ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr key={item.id} className="align-top hover:bg-surface-muted/40">
                    <td className="px-4 py-3.5 body-6 whitespace-nowrap text-fg-muted tabular-nums">
                      {item.created_at ? formatDateTime(item.created_at, timeZone) : "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-md border border-border bg-surface-muted px-2.5 py-0.5 caption-5 font-semibold text-fg">
                        {item.action}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="body-6 font-medium text-fg">{item.actor_name ?? "System / CLI"}</p>
                      <p className="caption-5 text-fg-muted">{item.actor_email ?? item.ip_address ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="body-6 font-medium text-fg">{item.business_name ?? "Platform"}</p>
                      {item.business_slug && (
                        <p className="caption-5 text-fg-muted">/sites/{item.business_slug}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 caption-5 text-fg-muted tabular-nums">
                      <p className="text-fg">
                        {item.entity_type ?? "event"}
                        {item.entity_id !== null ? ` #${item.entity_id}` : ""}
                      </p>
                      {item.request_id && <p className="truncate max-w-44">{item.request_id}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 lg:hidden">
            {items.map((item) => (
              <article key={item.id} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex rounded-md border border-border bg-surface-muted px-2 py-0.5 caption-5 font-semibold text-fg">
                    {item.action}
                  </span>
                  <span className="caption-5 text-fg-muted tabular-nums">
                    {item.created_at ? formatDateTime(item.created_at, timeZone) : "—"}
                  </span>
                </div>
                <p className="body-6 font-medium text-fg">
                  {item.actor_name ?? "System / CLI"}
                  {item.business_name ? ` • ${item.business_name}` : ""}
                </p>
                {item.request_id && (
                  <p className="truncate caption-5 text-fg-muted tabular-nums">Req: {item.request_id}</p>
                )}
              </article>
            ))}
          </div>

          {meta.total_pages > 1 && (
            <nav aria-label="Audit pagination" className="flex flex-wrap items-center justify-between gap-3">
              <p className="body-6 text-fg-muted tabular-nums">
                Page {meta.page} of {meta.total_pages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => applyFilters({ page: meta.page - 1 })}
                  className={buttonClasses("secondary", "sm", "disabled:opacity-50")}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.total_pages}
                  onClick={() => applyFilters({ page: meta.page + 1 })}
                  className={buttonClasses("secondary", "sm", "disabled:opacity-50")}
                >
                  <span>Next</span>
                  <ChevronRight aria-hidden="true" className="size-4" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
