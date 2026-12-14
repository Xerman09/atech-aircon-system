"use client";

import {
  AlertCircle,
  ArrowRightLeft,
  Camera,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { QuotationPrintPreview } from "@/components/QuotationPrintPreview";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import type { PaginationMeta, TenantCustomer } from "@/lib/crm";
import { formatDate, formatMoney, todayInTimeZone } from "@/lib/format";
import {
  convertQuotationToInvoiceAction,
  deleteQuotationAction,
  deleteQuotationAttachmentAction,
  saveQuotationAction,
  uploadQuotationAttachmentAction,
} from "@/lib/quotation-actions";
import {
  AC_MAINTENANCE_QUOTE_TEMPLATE,
  AC_REPAIR_QUOTE_TEMPLATE,
  QUOTATION_STATUS_LABELS,
  QUOTATION_TYPE_LABELS,
  quotationAttachmentSrc,
  type QuotationAttachment,
  type QuotationFilters,
  type QuotationServiceRate,
  type QuotationStatus,
  type QuotationSummary,
  type QuotationType,
  type TenantQuotation,
} from "@/lib/quotations";

const STATUS_ENTRIES: [QuotationStatus, string][] = [
  ["draft", "Draft"],
  ["sent", "Sent"],
  ["approved", "Approved"],
  ["declined", "Declined"],
  ["converted", "Converted to Invoice"],
];
const STATUS_OPTIONS = STATUS_ENTRIES.map(([, label]) => label);
const LABEL_TO_STATUS = Object.fromEntries(
  STATUS_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, QuotationStatus>;

const EDITABLE_STATUS_ENTRIES: [QuotationStatus, string][] = [
  ["draft", "Draft"],
  ["sent", "Sent"],
  ["approved", "Approved"],
  ["declined", "Declined"],
];
const EDITABLE_STATUS_OPTIONS = EDITABLE_STATUS_ENTRIES.map(([, label]) => label);

interface DraftLineItem {
  description: string;
  quantity: string;
  unit_price: string;
}

interface DraftServiceRate {
  description: string;
  unit_label: string;
  unit_rate: string;
}

export interface QuotationsViewProps {
  slug: string;
  basePath: string;
  invoicesPath: string;
  businessName: string;
  businessAddress: string | null;
  businessPhone: string | null;
  businessEmail: string | null;
  defaultSignatoryName: string;
  timezone: string;
  currency: string;
  canDelete: boolean;
  quotations: TenantQuotation[];
  customers: TenantCustomer[];
  meta: PaginationMeta;
  summary: QuotationSummary;
  filters: QuotationFilters;
  error: string | null;
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function QuotationsView({
  slug,
  basePath,
  invoicesPath,
  businessName,
  businessAddress,
  businessPhone,
  businessEmail,
  defaultSignatoryName,
  timezone,
  currency,
  canDelete,
  quotations,
  customers,
  meta,
  summary,
  filters,
  error,
}: QuotationsViewProps) {
  const router = useRouter();
  const baseId = useId();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [query, setQuery] = useState(filters.q ?? "");
  const [statusFilter, setStatusFilter] = useState(filters.status ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Preview modal
  const [previewQuote, setPreviewQuote] = useState<TenantQuotation | null>(null);

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TenantQuotation | null>(null);
  const todayIso = todayInTimeZone(timezone);

  const [customerId, setCustomerId] = useState<number | null>(null);
  const [quoteDate, setQuoteDate] = useState(todayIso);
  const [validUntil, setValidUntil] = useState(() => addDaysIso(todayIso, 15));
  const [status, setStatus] = useState<QuotationStatus>("draft");
  const [quotationType, setQuotationType] = useState<QuotationType>("maintenance");
  const [clientName, setClientName] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [subject, setSubject] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.subject);
  const [introText, setIntroText] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.intro_text);
  const [rateSectionTitle, setRateSectionTitle] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.rate_section_title);
  const [items, setItems] = useState<DraftLineItem[]>(
    AC_MAINTENANCE_QUOTE_TEMPLATE.items.map((it) => ({
      description: it.description,
      quantity: String(it.quantity),
      unit_price: String(it.unit_price),
    })),
  );
  const [serviceRates, setServiceRates] = useState<DraftServiceRate[]>(
    AC_MAINTENANCE_QUOTE_TEMPLATE.service_rates.map((r) => ({
      description: r.description,
      unit_label: r.unit_label,
      unit_rate: String(r.unit_rate),
    })),
  );
  const [inclusionsText, setInclusionsText] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.inclusions.join("\n"));
  const [termsText, setTermsText] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.terms.join("\n"));
  const [signatoryName, setSignatoryName] = useState(defaultSignatoryName);
  const [signatoryTitle, setSignatoryTitle] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.signatory_title);
  const [existingAttachments, setExistingAttachments] = useState<QuotationAttachment[]>([]);
  const [pendingPhotos, setPendingPhotos] = useState<File[]>([]);
  const [photoCaption, setPhotoCaption] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const customerOptions = useMemo(
    () =>
      customers.map((c) =>
        c.customer_code ? `${c.full_name} (${c.customer_code})` : c.full_name,
      ),
    [customers],
  );
  const labelToCustomer = useMemo(
    () =>
      new Map(
        customers.map((c) => [
          c.customer_code ? `${c.full_name} (${c.customer_code})` : c.full_name,
          c,
        ]),
      ),
    [customers],
  );
  const customerIdToLabel = useMemo(
    () =>
      new Map(
        customers.map((c) => [
          c.id,
          c.customer_code ? `${c.full_name} (${c.customer_code})` : c.full_name,
        ]),
      ),
    [customers],
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setModalOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  function applyFilters(next: { q?: string; status?: string; page?: number }) {
    const qs = new URLSearchParams();
    const q = (next.q ?? query).trim();
    const st = next.status ?? statusFilter;
    const pg = next.page ?? 1;
    if (q) qs.set("q", q);
    if (st) qs.set("status", st);
    if (pg > 1) qs.set("page", String(pg));
    const str = qs.toString();
    startTransition(() => {
      router.push(str ? `${basePath}?${str}` : basePath);
    });
  }

  function handleSearchChange(val: string) {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      applyFilters({ q: val, page: 1 });
    }, 300);
  }

  function applyMaintenanceTemplate() {
    setQuotationType("maintenance");
    setSubject(AC_MAINTENANCE_QUOTE_TEMPLATE.subject);
    setIntroText(AC_MAINTENANCE_QUOTE_TEMPLATE.intro_text);
    setRateSectionTitle(AC_MAINTENANCE_QUOTE_TEMPLATE.rate_section_title);
    setItems(
      AC_MAINTENANCE_QUOTE_TEMPLATE.items.map((it) => ({
        description: it.description,
        quantity: String(it.quantity),
        unit_price: String(it.unit_price),
      })),
    );
    setServiceRates(
      AC_MAINTENANCE_QUOTE_TEMPLATE.service_rates.map((r) => ({
        description: r.description,
        unit_label: r.unit_label,
        unit_rate: String(r.unit_rate),
      })),
    );
    setInclusionsText(AC_MAINTENANCE_QUOTE_TEMPLATE.inclusions.join("\n"));
    setTermsText(AC_MAINTENANCE_QUOTE_TEMPLATE.terms.join("\n"));
    if (!signatoryTitle.trim()) {
      setSignatoryTitle(AC_MAINTENANCE_QUOTE_TEMPLATE.signatory_title);
    }
  }

  function applyRepairTemplate() {
    setQuotationType("repair");
    setSubject(AC_REPAIR_QUOTE_TEMPLATE.subject);
    setIntroText(AC_REPAIR_QUOTE_TEMPLATE.intro_text);
    setRateSectionTitle(AC_REPAIR_QUOTE_TEMPLATE.rate_section_title);
    setItems(
      AC_REPAIR_QUOTE_TEMPLATE.items.map((it) => ({
        description: it.description,
        quantity: String(it.quantity),
        unit_price: String(it.unit_price),
      })),
    );
    setServiceRates([]);
    setInclusionsText("");
    setTermsText(AC_REPAIR_QUOTE_TEMPLATE.terms.join("\n"));
    if (!signatoryTitle.trim()) {
      setSignatoryTitle(AC_REPAIR_QUOTE_TEMPLATE.signatory_title);
    }
  }

  function openCreate(kind: "maintenance" | "repair" = "maintenance") {
    setEditing(null);
    setCustomerId(null);
    setQuoteDate(todayIso);
    setValidUntil(addDaysIso(todayIso, 15));
    setStatus("draft");
    setClientName("");
    setClientAddress("");
    if (kind === "repair") {
      applyRepairTemplate();
    } else {
      applyMaintenanceTemplate();
    }
    setSignatoryName(defaultSignatoryName);
    setSignatoryTitle(AC_MAINTENANCE_QUOTE_TEMPLATE.signatory_title);
    setExistingAttachments([]);
    setPendingPhotos([]);
    setPhotoCaption("");
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(q: TenantQuotation) {
    setEditing(q);
    setCustomerId(q.customer_id);
    setQuoteDate(q.quote_date);
    setValidUntil(q.valid_until ?? "");
    setStatus(q.status === "converted" ? "approved" : q.status);
    setQuotationType(q.quotation_type ?? "maintenance");
    setClientName(q.client_name);
    setClientAddress(q.client_address ?? "");
    setSubject(q.subject);
    setIntroText(q.intro_text ?? "");
    setRateSectionTitle(q.rate_section_title || "CLEANING RATE");
    setItems(
      q.items.length > 0
        ? q.items.map((it) => ({
            description: it.description,
            quantity: String(it.quantity),
            unit_price: String(it.unit_price),
          }))
        : [{ description: "", quantity: "1", unit_price: "0" }],
    );
    setServiceRates(
      q.service_rates.map((r) => ({
        description: r.description,
        unit_label: r.unit_label,
        unit_rate: String(r.unit_rate),
      })),
    );
    setInclusionsText(q.inclusions.join("\n"));
    setTermsText(q.terms.join("\n"));
    setSignatoryName(q.signatory_name ?? "");
    setSignatoryTitle(q.signatory_title ?? "");
    setExistingAttachments(q.attachments ?? []);
    setPendingPhotos([]);
    setPhotoCaption("");
    setFieldErrors({});
    setModalOpen(true);
  }

  const draftTotal = useMemo(
    () =>
      items.reduce((sum, it) => {
        const qty = Number(it.quantity) || 0;
        const price = Number(it.unit_price) || 0;
        return sum + Math.max(0, qty) * Math.max(0, price);
      }, 0),
    [items],
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    const parsedItems = items
      .map((it) => ({
        description: it.description.trim(),
        quantity: Number(it.quantity) || 0,
        unit_price: Number(it.unit_price) || 0,
      }))
      .filter((it) => it.description !== "");

    const parsedRates: QuotationServiceRate[] = serviceRates
      .map((r) => ({
        description: r.description.trim(),
        unit_label: r.unit_label.trim() || "Per Unit",
        unit_rate: Number(r.unit_rate) || 0,
      }))
      .filter((r) => r.description !== "");

    const inclusions = inclusionsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const terms = termsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    startTransition(async () => {
      const res = await saveQuotationAction(slug, {
        id: editing?.id,
        customer_id: customerId,
        quote_date: quoteDate,
        valid_until: validUntil || null,
        status,
        quotation_type: quotationType,
        client_name: clientName.trim(),
        client_address: clientAddress.trim() || null,
        subject: subject.trim(),
        intro_text: introText.trim() || null,
        rate_section_title: rateSectionTitle.trim() || "CLEANING RATE",
        items: parsedItems,
        service_rates: parsedRates,
        inclusions,
        terms,
        signatory_name: signatoryName.trim() || null,
        signatory_title: signatoryTitle.trim() || null,
      });

      if (!res.ok || !res.quotation) {
        setFieldErrors(res.fieldErrors);
        setFeedback({ type: "error", message: res.error ?? "Unable to save quotation." });
        return;
      }

      let latestQuote = res.quotation;
      for (const file of pendingPhotos) {
        const fd = new FormData();
        fd.append("photo", file);
        if (photoCaption.trim()) {
          fd.append("caption", photoCaption.trim());
        }
        const up = await uploadQuotationAttachmentAction(slug, latestQuote.id, fd);
        if (up.ok && up.quotation) {
          latestQuote = up.quotation;
        }
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        message: editing
          ? `Updated quotation ${latestQuote.quote_number} for ${latestQuote.client_name}.`
          : `Created quotation ${latestQuote.quote_number} (${formatMoney(latestQuote.total_amount, currency)}).`,
      });
      setPreviewQuote(latestQuote);
      router.refresh();
    });
  }

  function handleRemoveAttachment(filename: string) {
    if (!editing) return;
    startTransition(async () => {
      const res = await deleteQuotationAttachmentAction(slug, editing.id, filename);
      if (res.ok && res.quotation) {
        setExistingAttachments(res.quotation.attachments ?? []);
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.error ?? "Unable to remove photo." });
      }
    });
  }

  function handleConvert(q: TenantQuotation) {
    setFeedback(null);
    startTransition(async () => {
      const res = await convertQuotationToInvoiceAction(slug, q.id);
      if (res.ok) {
        setFeedback({
          type: "success",
          message: `Converted ${q.quote_number} into a draft invoice. You can review and issue it under Invoices.`,
        });
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.error ?? "Unable to convert quotation." });
      }
    });
  }

  function handleDelete(q: TenantQuotation) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteQuotationAction(slug, q.id);
      if (res.ok) {
        setFeedback({ type: "success", message: `Deleted quotation ${q.quote_number}.` });
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.error ?? "Unable to delete quotation." });
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards */}
      <section aria-label="Quotation summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Total Quotations</span>
            <FileText aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">{summary.total_count}</p>
          <p className="mt-1 caption-5 text-fg-muted">All active proposals</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Total Quoted Value</span>
            <FileSpreadsheet aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.total_quoted, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Combined proposal value</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Approved / Converted</span>
            <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">{summary.approved_count}</p>
          <p className="mt-1 caption-5 text-fg-muted">Won maintenance deals</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Open (Draft / Sent)</span>
            <Sparkles aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">{summary.open_count}</p>
          <p className="mt-1 caption-5 text-fg-muted">Awaiting client approval</p>
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-success/40 bg-success/10 text-fg"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "error" ? (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="inline-flex size-9 items-center justify-center rounded-lg hover:bg-surface/40"
            aria-label="Dismiss notification"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}

      {/* Filter & Create Bar */}
      <section aria-label="Filter quotations" className="rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${baseId}-search`} className="mb-1.5 block title-4 text-fg">
                Search Quotations
              </label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
                />
                <input
                  id={`${baseId}-search`}
                  type="search"
                  value={query}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Quote #, client name, subject..."
                  className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-3 pl-9 body-3 text-fg placeholder:text-fg-subtle focus-visible:outline-2"
                />
              </div>
            </div>

            <Combobox
              label="Status"
              allLabel="All Statuses"
              options={STATUS_OPTIONS}
              value={statusFilter ? (QUOTATION_STATUS_LABELS[statusFilter as QuotationStatus] ?? "") : ""}
              onChange={(label) => {
                const next = label ? (LABEL_TO_STATUS[label] ?? "") : "";
                setStatusFilter(next);
                applyFilters({ status: next, page: 1 });
              }}
              placeholder="Filter status"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => openCreate("repair")} className={buttonClasses("secondary", "md")}>
              <Wrench aria-hidden="true" className="size-4 text-accent-strong" />
              <span>New Repair Quote</span>
            </button>
            <button type="button" onClick={() => openCreate("maintenance")} className={buttonClasses("primary", "md")}>
              <Plus aria-hidden="true" className="size-4" />
              <span>New Quotation</span>
            </button>
          </div>
        </div>
      </section>

      {/* List */}
      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-8 text-center"
        >
          <AlertCircle aria-hidden="true" className="size-8 text-destructive" />
          <p className="title-3 font-semibold text-fg">Unable to load quotations</p>
          <p className="body-6 text-fg-muted">{error}</p>
          <button type="button" onClick={() => router.refresh()} className={buttonClasses("primary", "sm")}>
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : quotations.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface p-10 text-center">
          <FileText aria-hidden="true" className="size-8 text-accent-strong" />
          <p className="title-3 font-semibold text-fg">No quotations yet</p>
          <p className="max-w-md body-6 text-fg-muted">
            Create an office or residential AC maintenance quotation with pre-built cleaning rates,
            service rates, inclusions, and terms &amp; conditions.
          </p>
          <button type="button" onClick={() => openCreate("maintenance")} className={`mt-2 ${buttonClasses("primary", "sm")}`}>
            <Plus aria-hidden="true" className="size-4" />
            <span>Create First Quotation</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm dark:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60 caption-1 text-fg-muted">
                  <th className="px-4 py-3">Quote # &amp; Date</th>
                  <th className="px-4 py-3">Client &amp; Subject</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border body-6">
                {quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold tabular-nums text-fg">{q.quote_number}</p>
                      <p className="caption-5 text-fg-muted">{formatDate(q.quote_date, timezone)}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-fg">{q.client_name}</p>
                        {q.quotation_type && (
                          <span className="rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-medium text-fg-muted">
                            {QUOTATION_TYPE_LABELS[q.quotation_type] ?? q.quotation_type}
                          </span>
                        )}
                        {q.attachments && q.attachments.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-accent/15 px-2 py-0.5 caption-5 font-semibold text-accent-strong">
                            <Camera aria-hidden="true" className="size-3" />
                            <span>{q.attachments.length}</span>
                          </span>
                        )}
                      </div>
                      <p className="caption-5 text-fg-muted">{q.subject}</p>
                      {q.client_address && (
                        <p className="mt-0.5 caption-5 text-fg-subtle">{q.client_address}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 caption-5 font-semibold ${
                          q.status === "approved" || q.status === "converted"
                            ? "bg-success/15 text-success"
                            : q.status === "declined"
                              ? "bg-destructive/15 text-destructive"
                              : "bg-surface-muted text-fg"
                        }`}
                      >
                        {QUOTATION_STATUS_LABELS[q.status]}
                      </span>
                      {q.converted_invoice_number && (
                        <p className="mt-1 caption-5">
                          <Link href={invoicesPath} className="font-medium text-accent-strong hover:underline">
                            {q.converted_invoice_number}
                          </Link>
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-bold tabular-nums text-fg">
                      {formatMoney(q.total_amount, q.currency || currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewQuote(q)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 caption-5 font-semibold text-fg hover:bg-surface-muted"
                        >
                          <Printer aria-hidden="true" className="size-3.5 text-accent-strong" />
                          <span>Preview / Print</span>
                        </button>
                        {q.status !== "converted" && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleConvert(q)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-accent-strong/30 bg-accent/10 px-2.5 py-1 caption-5 font-semibold text-accent-strong hover:bg-accent/20"
                          >
                            <ArrowRightLeft aria-hidden="true" className="size-3.5" />
                            <span>To Invoice</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(q)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 caption-5 font-semibold text-fg hover:bg-surface-muted"
                        >
                          <Pencil aria-hidden="true" className="size-3.5 text-accent-strong" />
                          <span>Edit</span>
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDelete(q)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-destructive/30 px-2.5 py-1 caption-5 font-semibold text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 aria-hidden="true" className="size-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.total_pages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 caption-5 text-fg-muted">
              <span>
                Page {meta.page} of {meta.total_pages} ({meta.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1 || isPending}
                  onClick={() => applyFilters({ page: meta.page - 1 })}
                  className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 py-1 font-medium text-fg disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.total_pages || isPending}
                  onClick={() => applyFilters({ page: meta.page + 1 })}
                  className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 py-1 font-medium text-fg disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Quotation Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-modal-title`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
              <div>
                <h2 id={`${baseId}-modal-title`} className="title-2 font-semibold text-fg">
                  {editing ? `Edit Quotation ${editing.quote_number}` : "Create AC Maintenance Quotation"}
                </h2>
                <p className="caption-5 text-fg-muted">
                  Customize cleaning rates, service rate schedule, inclusions, and terms &amp; conditions.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={applyMaintenanceTemplate}
                  className={buttonClasses(quotationType === "maintenance" ? "primary" : "secondary", "sm")}
                >
                  <Sparkles aria-hidden="true" className="size-3.5" />
                  <span>Maintenance Template</span>
                </button>
                <button
                  type="button"
                  onClick={applyRepairTemplate}
                  className={buttonClasses(quotationType === "repair" ? "primary" : "secondary", "sm")}
                >
                  <Wrench aria-hidden="true" className="size-3.5" />
                  <span>Repair Template</span>
                </button>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-6">
                {/* Client & Metadata */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor={`${baseId}-qdate`} className="mb-1.5 block title-4 text-fg">
                      Quotation Date <span className="text-destructive">*</span>
                    </label>
                    <input
                      id={`${baseId}-qdate`}
                      type="date"
                      required
                      value={quoteDate}
                      onChange={(e) => setQuoteDate(e.target.value)}
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-valid`} className="mb-1.5 block title-4 text-fg">
                      Valid Until
                    </label>
                    <input
                      id={`${baseId}-valid`}
                      type="date"
                      value={validUntil}
                      onChange={(e) => setValidUntil(e.target.value)}
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                  <Combobox
                    label="Status"
                    allLabel="Draft"
                    options={EDITABLE_STATUS_OPTIONS}
                    value={QUOTATION_STATUS_LABELS[status]}
                    onChange={(label) => setStatus(LABEL_TO_STATUS[label] ?? "draft")}
                    placeholder="Select status"
                  />
                </div>

                {customerOptions.length > 0 && (
                  <Combobox
                    label="Link Existing Customer (Optional — auto-fills name & address)"
                    allLabel="Enter client manually"
                    options={customerOptions}
                    value={customerId ? (customerIdToLabel.get(customerId) ?? "") : ""}
                    onChange={(label) => {
                      const picked = label ? labelToCustomer.get(label) : undefined;
                      if (picked) {
                        setCustomerId(picked.id);
                        setClientName(picked.company_name || picked.full_name);
                        const addr = [
                          picked.address_line,
                          picked.barangay,
                          picked.city,
                          picked.province,
                        ]
                          .filter(Boolean)
                          .join(", ");
                        if (addr) setClientAddress(addr);
                      } else {
                        setCustomerId(null);
                      }
                    }}
                    placeholder="Search customer..."
                  />
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-client`} className="mb-1.5 block title-4 text-fg">
                      Client / Company Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      id={`${baseId}-client`}
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g. ROOCH HOLDINGS INC."
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                    {fieldErrors.client_name && (
                      <p className="mt-1 caption-5 text-destructive">{fieldErrors.client_name}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={`${baseId}-address`} className="mb-1.5 block title-4 text-fg">
                      Client Address
                    </label>
                    <input
                      id={`${baseId}-address`}
                      type="text"
                      value={clientAddress}
                      onChange={(e) => setClientAddress(e.target.value)}
                      placeholder="e.g. Gonzales St. Bonuan Boquig Dagupan City, Pangasinan"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor={`${baseId}-subject`} className="mb-1.5 block title-4 text-fg">
                      Subject <span className="text-destructive">*</span>
                    </label>
                    <input
                      id={`${baseId}-subject`}
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor={`${baseId}-intro`} className="mb-1.5 block title-4 text-fg">
                      Opening Letter
                    </label>
                    <textarea
                      id={`${baseId}-intro`}
                      rows={2}
                      value={introText}
                      onChange={(e) => setIntroText(e.target.value)}
                      className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                </div>

                {/* Primary Rate Table (CLEANING RATE) */}
                <div className="rounded-xl border border-border bg-surface-muted/30 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label="Rate table heading"
                      value={rateSectionTitle}
                      onChange={(e) => setRateSectionTitle(e.target.value)}
                      className="rounded-md border border-border-strong bg-surface px-2.5 py-1 title-4 font-bold text-fg uppercase"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => [...prev, { description: "", quantity: "1", unit_price: "0" }])
                      }
                      className={buttonClasses("secondary", "sm")}
                    >
                      <Plus aria-hidden="true" className="size-3.5" />
                      <span>Add Item</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-2">
                    {items.map((item, idx) => {
                      const lineAmount = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
                      return (
                        <div key={idx} className="grid gap-2 sm:grid-cols-[2fr_90px_130px_120px_auto] sm:items-center">
                          <input
                            type="text"
                            placeholder="Description (e.g. Wall Mounted Split Type)"
                            value={item.description}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row)),
                              )
                            }
                            className="min-h-10 rounded-lg border border-border-strong bg-surface px-3 py-1.5 body-6 text-fg"
                          />
                          <input
                            type="number"
                            step="1"
                            min="1"
                            aria-label={`Item ${idx + 1} quantity`}
                            value={item.quantity}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, quantity: e.target.value } : row)),
                              )
                            }
                            className="min-h-10 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-center body-6 tabular-nums text-fg"
                          />
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            aria-label={`Item ${idx + 1} unit price`}
                            value={item.unit_price}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, unit_price: e.target.value } : row)),
                              )
                            }
                            className="min-h-10 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-right body-6 tabular-nums text-fg"
                          />
                          <p className="text-right body-6 font-semibold tabular-nums text-fg">
                            {formatMoney(lineAmount, currency)}
                          </p>
                          <button
                            type="button"
                            aria-label={`Remove item ${idx + 1}`}
                            disabled={items.length <= 1}
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="inline-flex size-9 items-center justify-center rounded-lg text-fg-muted hover:text-destructive disabled:opacity-30"
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-3 border-t border-border pt-3">
                    <span className="title-4 text-fg-muted">TOTAL</span>
                    <span className="heading-6 font-bold tabular-nums text-fg">
                      {formatMoney(draftTotal, currency)}
                    </span>
                  </div>
                  {fieldErrors.items && <p className="mt-1 caption-5 text-destructive">{fieldErrors.items}</p>}
                </div>

                {/* Service Rate Schedule */}
                <div className="rounded-xl border border-border bg-surface-muted/30 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="title-4 font-bold text-fg uppercase">SERVICE RATE (Optional Reference)</p>
                    <button
                      type="button"
                      onClick={() =>
                        setServiceRates((prev) => [
                          ...prev,
                          { description: "", unit_label: "Per Unit", unit_rate: "0" },
                        ])
                      }
                      className={buttonClasses("secondary", "sm")}
                    >
                      <Plus aria-hidden="true" className="size-3.5" />
                      <span>Add Rate</span>
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {serviceRates.map((rate, idx) => (
                      <div key={idx} className="grid gap-2 sm:grid-cols-[2fr_140px_130px_auto] sm:items-center">
                        <input
                          type="text"
                          placeholder="e.g. Split-Type Aircon Check-Up"
                          value={rate.description}
                          onChange={(e) =>
                            setServiceRates((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)),
                            )
                          }
                          className="min-h-10 rounded-lg border border-border-strong bg-surface px-3 py-1.5 body-6 text-fg"
                        />
                        <input
                          type="text"
                          placeholder="Per Unit"
                          value={rate.unit_label}
                          onChange={(e) =>
                            setServiceRates((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, unit_label: e.target.value } : r)),
                            )
                          }
                          className="min-h-10 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-center body-6 text-fg"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={rate.unit_rate}
                          onChange={(e) =>
                            setServiceRates((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, unit_rate: e.target.value } : r)),
                            )
                          }
                          className="min-h-10 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-right body-6 tabular-nums text-fg"
                        />
                        <button
                          type="button"
                          aria-label={`Remove service rate ${idx + 1}`}
                          onClick={() => setServiceRates((prev) => prev.filter((_, i) => i !== idx))}
                          className="inline-flex size-9 items-center justify-center rounded-lg text-fg-muted hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Inspection / Damage Photos */}
                <div className="rounded-xl border border-border bg-surface-muted/30 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Camera aria-hidden="true" className="size-4 text-accent-strong" />
                      <p className="title-4 font-bold text-fg uppercase">
                        Inspection / Damage Photos (Optional — shown on printed quotation)
                      </p>
                    </div>
                    <span className="caption-5 text-fg-muted">JPEG / PNG / WebP &le; 5MB</span>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`${baseId}-photos`} className="mb-1 block caption-5 font-medium text-fg">
                        Attach Photo(s)
                      </label>
                      <input
                        id={`${baseId}-photos`}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={(e) => setPendingPhotos(Array.from(e.target.files ?? []).slice(0, 6))}
                        className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-6 text-fg file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-2.5 file:py-1 file:caption-5 file:font-semibold file:text-fg"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-photo-cap`} className="mb-1 block caption-5 font-medium text-fg">
                        Photo Caption (Optional)
                      </label>
                      <input
                        id={`${baseId}-photo-cap`}
                        type="text"
                        value={photoCaption}
                        onChange={(e) => setPhotoCaption(e.target.value)}
                        placeholder="e.g. Burnt communication wire at CEO Office unit"
                        className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                      />
                    </div>
                  </div>

                  {pendingPhotos.length > 0 && (
                    <p className="mt-2 caption-5 font-medium text-accent-strong">
                      Ready to upload: {pendingPhotos.map((f) => f.name).join(", ")}
                    </p>
                  )}

                  {existingAttachments.length > 0 && editing && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      {existingAttachments.map((att) => (
                        <div
                          key={att.filename}
                          className="relative overflow-hidden rounded-lg border border-border bg-surface"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- authenticated tenant-scoped BFF image */}
                          <img
                            src={quotationAttachmentSrc(editing.id, att.filename)}
                            alt={att.caption || "Quotation photo"}
                            className="h-28 w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                            <span className="truncate caption-5 text-fg-muted">
                              {att.caption || att.filename}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${att.filename}`}
                              onClick={() => handleRemoveAttachment(att.filename)}
                              className="inline-flex size-7 shrink-0 items-center justify-center rounded text-fg-muted hover:text-destructive"
                            >
                              <Trash2 aria-hidden="true" className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Inclusions & Terms */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-inclusions`} className="mb-1.5 block title-4 text-fg">
                      Inclusions (one per line)
                    </label>
                    <textarea
                      id={`${baseId}-inclusions`}
                      rows={6}
                      value={inclusionsText}
                      onChange={(e) => setInclusionsText(e.target.value)}
                      className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-6 text-fg"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-terms`} className="mb-1.5 block title-4 text-fg">
                      Terms and Conditions (one per line)
                    </label>
                    <textarea
                      id={`${baseId}-terms`}
                      rows={6}
                      value={termsText}
                      onChange={(e) => setTermsText(e.target.value)}
                      className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-6 text-fg"
                    />
                  </div>
                </div>

                {/* Signatory */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-sig-name`} className="mb-1.5 block title-4 text-fg">
                      Signatory Name
                    </label>
                    <input
                      id={`${baseId}-sig-name`}
                      type="text"
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      placeholder="e.g. LESTER M. FERNANDEZ"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-sig-title`} className="mb-1.5 block title-4 text-fg">
                      Signatory Title
                    </label>
                    <input
                      id={`${baseId}-sig-title`}
                      type="text"
                      value={signatoryTitle}
                      onChange={(e) => setSignatoryTitle(e.target.value)}
                      placeholder="e.g. Head Aircon Technician"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-surface px-6 py-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={buttonClasses("secondary", "md")}
                >
                  Cancel
                </button>
                <button type="submit" disabled={isPending} className={buttonClasses("primary", "md")}>
                  {isPending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
                  <span>{editing ? "Save Quotation" : "Save & Preview Quotation"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Formal Printable Quotation Preview Modal */}
      {previewQuote && (
        <QuotationPrintPreview
          quotation={previewQuote}
          businessName={businessName}
          businessAddress={businessAddress}
          businessPhone={businessPhone}
          businessEmail={businessEmail}
          timezone={timezone}
          onClose={() => setPreviewQuote(null)}
        />
      )}
    </div>
  );
}
