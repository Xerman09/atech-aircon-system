"use client";

import {
  AlertCircle,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Inbox,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import type { InquiryFilters, InquiryStatus, PaginationMeta, TenantInquiry } from "@/lib/crm";
import { convertInquiryToCustomerAction, updateInquiryStatusAction } from "@/lib/crm-actions";
import { formatDate, formatDateTime } from "@/lib/format";

const STATUS_OPTIONS: InquiryStatus[] = ["new", "contacted", "converted", "closed", "spam"];
const SERVICE_OPTIONS = [
  "cleaning",
  "installation",
  "repair",
  "pms",
  "freon_charging",
  "inspection",
  "unit_purchase",
  "other",
];

function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  if (status === "new") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-warning">
        <Clock aria-hidden="true" className="size-3.5" />
        <span>New</span>
      </span>
    );
  }
  if (status === "contacted") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-accent-strong">
        <Phone aria-hidden="true" className="size-3.5" />
        <span>Contacted</span>
      </span>
    );
  }
  if (status === "converted") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-success">
        <CheckCircle2 aria-hidden="true" className="size-3.5" />
        <span>Converted</span>
      </span>
    );
  }
  if (status === "spam") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-destructive">
        <Ban aria-hidden="true" className="size-3.5" />
        <span>Spam</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-fg-muted">
      <X aria-hidden="true" className="size-3.5" />
      <span>Closed</span>
    </span>
  );
}

export interface InquiryQueueViewProps {
  slug: string;
  basePath: string;
  customersUrl: string;
  inquiries: TenantInquiry[];
  meta: PaginationMeta;
  error: string | null;
  filters: InquiryFilters;
  timeZone: string;
}

export function InquiryQueueView({
  slug,
  basePath,
  customersUrl,
  inquiries,
  meta,
  error,
  filters,
  timeZone,
}: InquiryQueueViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
    customerCode?: string | null;
  } | null>(null);
  const isFirstRender = useRef(true);

  function buildUrl(next: Partial<InquiryFilters>): string {
    const merged: InquiryFilters = {
      q: next.q !== undefined ? next.q : (filters.q ?? ""),
      status: next.status !== undefined ? next.status : (filters.status ?? ""),
      service_type: next.service_type !== undefined ? next.service_type : (filters.service_type ?? ""),
      page: next.page !== undefined ? next.page : 1,
    };
    const qs = new URLSearchParams();
    if (merged.q) qs.set("q", merged.q);
    if (merged.status) qs.set("status", merged.status);
    if (merged.service_type) qs.set("service_type", merged.service_type);
    if (merged.page && merged.page > 1) qs.set("page", String(merged.page));
    const str = qs.toString();
    return str ? `${basePath}?${str}` : basePath;
  }

  function applyFilters(next: Partial<InquiryFilters>) {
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

  async function handleConvert(inq: TenantInquiry) {
    setFeedback(null);
    setBusyId(inq.id);
    const res = await convertInquiryToCustomerAction(slug, inq.id);
    setBusyId(null);
    if (res.ok && res.customer) {
      setFeedback({
        type: "success",
        message: `Converted ${inq.full_name} to customer ${res.customer.customer_code ?? ""}.`,
        customerCode: res.customer.customer_code,
      });
      startTransition(() => router.refresh());
    } else {
      setFeedback({
        type: "error",
        message: res.error ?? "Unable to convert inquiry to customer.",
      });
    }
  }

  async function handleStatusChange(inq: TenantInquiry, nextStatus: Exclude<InquiryStatus, "converted">) {
    setFeedback(null);
    setBusyId(inq.id);
    const res = await updateInquiryStatusAction(slug, inq.id, nextStatus);
    setBusyId(null);
    if (res.ok) {
      setFeedback({
        type: "success",
        message: `Marked inquiry from ${inq.full_name} as ${nextStatus}.`,
      });
      startTransition(() => router.refresh());
    } else {
      setFeedback({
        type: "error",
        message: res.error ?? "Unable to update status.",
      });
    }
  }

  const hasFilters = Boolean(filters.q || filters.status || filters.service_type);

  return (
    <div className="flex flex-col gap-6">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-destructive/40 bg-surface text-destructive"
              : "border-success/40 bg-surface text-fg"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
            )}
            <span>{feedback.message}</span>
          </span>
          {feedback.customerCode && (
            <Link href={customersUrl} className="font-semibold text-accent-strong hover:underline">
              Open Customer CRM
            </Link>
          )}
        </div>
      )}

      {/* Filters */}
      <section aria-label="Filter inquiries" className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="inq-search" className="title-4 text-fg">
              Search leads
            </label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted" />
              <input
                id="inq-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Name, phone, email, or city"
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
            label="Lead Status"
            allLabel="All statuses"
            options={STATUS_OPTIONS}
            value={filters.status ?? ""}
            onChange={(v) => applyFilters({ status: v, page: 1 })}
          />

          <Combobox
            label="Service Type"
            allLabel="All service types"
            options={SERVICE_OPTIONS}
            value={filters.service_type ?? ""}
            onChange={(v) => applyFilters({ service_type: v, page: 1 })}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <p className="body-6 text-fg-muted tabular-nums">
            {isPending ? "Refreshing queue..." : `${meta.total} ${meta.total === 1 ? "inquiry" : "inquiries"}`}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                applyFilters({ q: "", status: "", service_type: "", page: 1 });
              }}
              className={buttonClasses("ghost", "sm")}
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Queue List */}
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
      ) : inquiries.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface p-12 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
            <Inbox aria-hidden="true" className="size-6" />
          </span>
          <h2 className="title-2 text-fg">No inquiries in queue</h2>
          <p className="max-w-md body-6 text-fg-muted">
            {hasFilters
              ? "No leads match your current filters."
              : "Customer booking requests submitted on your public storefront will appear here automatically."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {inquiries.map((inq) => {
            const rowBusy = busyId === inq.id;
            const loc = [inq.address_line, inq.barangay, inq.city].filter(Boolean).join(", ");
            return (
              <article
                key={inq.id}
                className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="title-2 font-semibold text-fg">{inq.full_name}</h3>
                      <span className="rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-semibold uppercase text-fg">
                        {inq.service_type.replace("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 caption-5 text-fg-muted tabular-nums">
                      INQ-{inq.id} &middot;{" "}
                      {inq.created_at ? formatDateTime(inq.created_at, timeZone) : "Just now"}
                    </p>
                  </div>
                  <InquiryStatusBadge status={inq.status} />
                </div>

                <div className="grid gap-3 border-y border-border py-3 body-6 sm:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <span className="caption-5 text-fg-muted">Contact</span>
                    <a href={`tel:${inq.phone}`} className="inline-flex items-center gap-1.5 font-medium text-accent-strong hover:underline">
                      <Phone aria-hidden="true" className="size-3.5" />
                      <span>{inq.phone}</span>
                    </a>
                    {inq.email && (
                      <a href={`mailto:${inq.email}`} className="inline-flex items-center gap-1.5 text-fg-muted hover:underline">
                        <Mail aria-hidden="true" className="size-3.5" />
                        <span className="truncate">{inq.email}</span>
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="caption-5 text-fg-muted">Location</span>
                    <p className="flex items-start gap-1.5 text-fg">
                      <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-accent-strong" />
                      <span>{loc || "Not specified"}</span>
                    </p>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="caption-5 text-fg-muted">Schedule &amp; Consent</span>
                    <p className="flex items-center gap-1.5 text-fg tabular-nums">
                      <Calendar aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>
                        {inq.preferred_date
                          ? formatDate(inq.preferred_date, timeZone)
                          : "Flexible date"}
                      </span>
                    </p>
                    {inq.consent_given && (
                      <span className="inline-flex items-center gap-1 caption-5 text-success">
                        <ShieldCheck aria-hidden="true" className="size-3.5" />
                        <span>RA 10173 Opt-In</span>
                      </span>
                    )}
                  </div>
                </div>

                {inq.message && (
                  <p className="rounded-lg bg-surface-muted px-3.5 py-2.5 body-6 text-fg">
                    {inq.message}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {inq.status === "new" && (
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => handleStatusChange(inq, "contacted")}
                      className={buttonClasses("secondary", "sm", "disabled:opacity-60")}
                    >
                      Mark Contacted
                    </button>
                  )}
                  {inq.status !== "closed" && inq.status !== "converted" && (
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => handleStatusChange(inq, "closed")}
                      className={buttonClasses("secondary", "sm", "disabled:opacity-60")}
                    >
                      Close
                    </button>
                  )}
                  {inq.status !== "converted" ? (
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => handleConvert(inq)}
                      className={buttonClasses("primary", "sm", "disabled:opacity-60")}
                    >
                      {rowBusy ? (
                        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      ) : (
                        <UserPlus aria-hidden="true" className="size-4" />
                      )}
                      <span>Convert to Customer</span>
                    </button>
                  ) : (
                    <Link href={customersUrl} className={buttonClasses("secondary", "sm")}>
                      <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
                      <span>View in Customer CRM</span>
                    </Link>
                  )}
                </div>
              </article>
            );
          })}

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
    </div>
  );
}
