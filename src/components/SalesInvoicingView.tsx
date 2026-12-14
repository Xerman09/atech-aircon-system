"use client";

import {
  AlertCircle,
  Ban,
  CheckCircle2,
  CreditCard,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { InvoicePrintPreview } from "@/components/InvoicePrintPreview";
import { PostPaymentModal } from "@/components/PostPaymentModal";
import { Combobox } from "@/components/ui/Combobox";
import type { PaginationMeta, TenantCustomer } from "@/lib/crm";
import { formatDate, formatMoney, todayInTimeZone } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments";
import {
  createInvoiceAction,
  fetchInvoiceDetailAction,
  updateInvoiceStatusAction,
} from "@/lib/invoice-actions";
import {
  DOCUMENT_TYPE_LABELS,
  INVOICE_ITEM_TYPE_LABELS,
  INVOICE_STATUS_LABELS,
  type InvoiceDocumentType,
  type InvoiceFilters,
  type InvoiceItemType,
  type InvoiceStatus,
  type InvoiceSummary,
  type TenantInvoice,
} from "@/lib/invoices";

const DOC_TYPE_ENTRIES: [InvoiceDocumentType, string][] = [
  ["invoice", "Invoice (INV)"],
  ["job_order", "Job Order (JO)"],
];
const DOC_TYPE_OPTIONS = DOC_TYPE_ENTRIES.map(([, label]) => label);
const LABEL_TO_DOC_TYPE = Object.fromEntries(
  DOC_TYPE_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, InvoiceDocumentType>;
const DOC_TYPE_TO_LABEL = Object.fromEntries(DOC_TYPE_ENTRIES) as Record<
  InvoiceDocumentType,
  string
>;

const STATUS_ENTRIES: [InvoiceStatus, string][] = [
  ["issued", "Issued (Unpaid)"],
  ["partially_paid", "Partially Paid"],
  ["paid", "Paid"],
  ["draft", "Draft"],
  ["void", "Void"],
];
const STATUS_OPTIONS = STATUS_ENTRIES.map(([, label]) => label);
const LABEL_TO_STATUS = Object.fromEntries(STATUS_ENTRIES.map(([k, v]) => [v, k])) as Record<
  string,
  InvoiceStatus
>;
const STATUS_TO_LABEL = Object.fromEntries(STATUS_ENTRIES) as Record<InvoiceStatus, string>;

const INITIAL_STATUS_ENTRIES: ["issued" | "draft", string][] = [
  ["issued", "Issued (Generates AR Balance)"],
  ["draft", "Draft (Quote / Pending Issue)"],
];
const INITIAL_STATUS_OPTIONS = INITIAL_STATUS_ENTRIES.map(([, label]) => label);
const LABEL_TO_INITIAL_STATUS = Object.fromEntries(
  INITIAL_STATUS_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, "issued" | "draft">;
const INITIAL_STATUS_TO_LABEL = Object.fromEntries(INITIAL_STATUS_ENTRIES) as Record<
  "issued" | "draft",
  string
>;

const ITEM_TYPE_ENTRIES: [InvoiceItemType, string][] = [
  ["unit_sale", "AC Unit Sale"],
  ["service", "Servicing / Labor"],
  ["parts", "Parts / Freon"],
  ["other", "Other Charge"],
];
const ITEM_TYPE_OPTIONS = ITEM_TYPE_ENTRIES.map(([, label]) => label);
const LABEL_TO_ITEM_TYPE = Object.fromEntries(
  ITEM_TYPE_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, InvoiceItemType>;
const ITEM_TYPE_TO_LABEL = Object.fromEntries(ITEM_TYPE_ENTRIES) as Record<
  InvoiceItemType,
  string
>;

interface DraftLineItem {
  key: string;
  item_type: InvoiceItemType;
  description: string;
  quantity: string;
  unit_price: string;
  discount_amount: string;
}

function statusBadge(status: InvoiceStatus) {
  if (status === "paid") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 caption-5 font-semibold text-success">
        {INVOICE_STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === "issued" || status === "partially_paid") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-0.5 caption-5 font-semibold text-warning">
        {INVOICE_STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === "void") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-danger/15 px-2.5 py-0.5 caption-5 font-semibold text-danger">
        {INVOICE_STATUS_LABELS[status]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 caption-5 font-semibold text-fg-muted">
      {INVOICE_STATUS_LABELS[status]}
    </span>
  );
}

export interface SalesInvoicingViewProps {
  slug: string;
  basePath: string;
  businessName?: string;
  timezone: string;
  currency: string;
  canVoid: boolean;
  invoices: TenantInvoice[];
  meta: PaginationMeta;
  summary: InvoiceSummary;
  customers: TenantCustomer[];
  filters: InvoiceFilters;
  error: string | null;
}

export function SalesInvoicingView({
  slug,
  basePath,
  businessName = "Aircon Shop",
  timezone,
  currency,
  canVoid,
  invoices,
  meta,
  summary,
  customers,
  filters,
  error,
}: SalesInvoicingViewProps) {
  const router = useRouter();
  const baseId = useId();
  const [isPending, startTransition] = useTransition();
  const [printInvoice, setPrintInvoice] = useState<TenantInvoice | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );

  const [query, setQuery] = useState(filters.q ?? "");
  const [docTypeFilter, setDocTypeFilter] = useState(filters.document_type ?? "");
  const [statusFilter, setStatusFilter] = useState(filters.status ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const customerMap = useMemo(() => {
    const labelToId: Record<string, number> = {};
    const idToLabel: Record<number, string> = {};
    const labels: string[] = [];
    for (const c of customers) {
      const code = c.customer_code ? `${c.customer_code} — ` : "";
      const label = `${code}${c.full_name}`;
      labelToId[label] = c.id;
      idToLabel[c.id] = label;
      labels.push(label);
    }
    return { labelToId, idToLabel, labels };
  }, [customers]);

  // Create Invoice Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const todayIso = todayInTimeZone(timezone);
  const [customerId, setCustomerId] = useState<number>(customers[0]?.id ?? 0);
  const [documentType, setDocumentType] = useState<InvoiceDocumentType>("invoice");
  const [initialStatus, setInitialStatus] = useState<"issued" | "draft">("issued");
  const [issueDate, setIssueDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState("");
  const [taxAmount, setTaxAmount] = useState("0");
  const [notes, setNotes] = useState("");
  const [lineItems, setLineItems] = useState<DraftLineItem[]>([
    {
      key: "line-1",
      item_type: "service",
      description: "",
      quantity: "1",
      unit_price: "",
      discount_amount: "0",
    },
  ]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Detail Modal State
  const [detailInvoice, setDetailInvoice] = useState<TenantInvoice | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Payment Modal State
  const [paymentTarget, setPaymentTarget] = useState<TenantInvoice | null>(null);

  useEffect(() => {
    if (!createOpen && !detailInvoice) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || paymentTarget) return;
      if (detailInvoice) {
        setDetailInvoice(null);
      } else if (createOpen) {
        setCreateOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [createOpen, detailInvoice, paymentTarget]);

  const computedTotals = useMemo(() => {
    let subtotal = 0;
    let discountTotal = 0;
    const lineTotals: number[] = [];

    for (const item of lineItems) {
      const qty = Math.max(0, Number(item.quantity) || 0);
      const price = Math.max(0, Number(item.unit_price) || 0);
      const disc = Math.max(0, Number(item.discount_amount) || 0);
      const gross = Math.round(qty * price * 100) / 100;
      const lineTotal = Math.max(0, Math.round((gross - disc) * 100) / 100);
      subtotal = Math.round((subtotal + gross) * 100) / 100;
      discountTotal = Math.round((discountTotal + Math.min(gross, disc)) * 100) / 100;
      lineTotals.push(lineTotal);
    }

    const tax = Math.max(0, Math.round((Number(taxAmount) || 0) * 100) / 100);
    const total = Math.max(0, Math.round((subtotal - discountTotal + tax) * 100) / 100);
    const balanceDue = total;

    return { subtotal, discountTotal, tax, total, balanceDue, lineTotals };
  }, [lineItems, taxAmount]);

  function applyFilters(next: {
    q?: string;
    document_type?: string;
    status?: string;
    page?: number;
  }) {
    const qs = new URLSearchParams();
    const q = (next.q ?? query).trim();
    const dt = next.document_type ?? docTypeFilter;
    const st = next.status ?? statusFilter;
    const pg = next.page ?? 1;

    if (q) qs.set("q", q);
    if (dt) qs.set("document_type", dt);
    if (st) qs.set("status", st);
    if (pg > 1) qs.set("page", String(pg));

    const str = qs.toString();
    startTransition(() => {
      router.push(str ? `${basePath}?${str}` : basePath);
    });
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function handleSearchChange(val: string) {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      applyFilters({ q: val, page: 1 });
    }, 300);
  }

  function resetCreateForm() {
    setCustomerId(customers[0]?.id ?? 0);
    setDocumentType("invoice");
    setInitialStatus("issued");
    setIssueDate(todayIso);
    setDueDate("");
    setTaxAmount("0");
    setNotes("");
    setLineItems([
      {
        key: `line-${Date.now()}`,
        item_type: "service",
        description: "",
        quantity: "1",
        unit_price: "",
        discount_amount: "0",
      },
    ]);
    setFieldErrors({});
  }

  function addLineItem(presetType: InvoiceItemType = "service") {
    setLineItems((prev) => [
      ...prev,
      {
        key: `line-${Date.now()}-${prev.length + 1}`,
        item_type: presetType,
        description: "",
        quantity: "1",
        unit_price: "",
        discount_amount: "0",
      },
    ]);
  }

  function updateLineItem(index: number, patch: Partial<DraftLineItem>) {
    setLineItems((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  function removeLineItem(index: number) {
    setLineItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    if (!customerId) {
      setFieldErrors({ customer_id: "Select a customer to bill." });
      return;
    }

    startTransition(async () => {
      const res = await createInvoiceAction(slug, {
        customer_id: customerId,
        document_type: documentType,
        status: initialStatus,
        issue_date: issueDate,
        due_date: dueDate ? dueDate : null,
        tax_total: Math.max(0, Number(taxAmount) || 0),
        notes: notes.trim() || null,
        items: lineItems.map((line) => ({
          item_type: line.item_type,
          description: line.description.trim(),
          quantity: Number(line.quantity) || 0,
          unit_price: Number(line.unit_price) || 0,
          discount_amount: Math.max(0, Number(line.discount_amount) || 0),
        })),
      });

      if (res.ok && res.invoice) {
        setCreateOpen(false);
        resetCreateForm();
        setFeedback({
          type: "success",
          message: `Created ${DOCUMENT_TYPE_LABELS[res.invoice.document_type]} ${res.invoice.invoice_number} for ${res.invoice.customer_name ?? "customer"} (${formatMoney(res.invoice.total_amount, currency)}).`,
        });
        router.refresh();
      } else {
        setFieldErrors(res.fieldErrors);
        setFeedback({
          type: "error",
          message: res.error ?? "Unable to create invoice.",
        });
      }
    });
  }

  async function openInvoiceDetail(inv: TenantInvoice) {
    setDetailInvoice(inv);
    setLoadingDetail(true);
    const res = await fetchInvoiceDetailAction(slug, inv.id);
    setLoadingDetail(false);
    if (res.ok && res.invoice) {
      setDetailInvoice(res.invoice);
    }
  }

  function handleStatusTransition(inv: TenantInvoice, nextStatus: "issued" | "void") {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateInvoiceStatusAction(slug, inv.id, nextStatus);
      if (res.ok && res.invoice) {
        setDetailInvoice(res.invoice);
        setFeedback({
          type: "success",
          message:
            nextStatus === "issued"
              ? `Issued ${res.invoice.invoice_number}. Outstanding AR balance is ${formatMoney(res.invoice.balance_due, currency)}.`
              : `Voided ${res.invoice.invoice_number}. AR balance cleared.`,
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: res.error ?? "Unable to update invoice status.",
        });
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* AR & Billing Summary KPI Cards */}
      <section aria-label="Accounts Receivable summary" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Total Billed (Active)</span>
            <FileSpreadsheet aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.total_billed, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Excludes draft and voided documents</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Total Collected</span>
            <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-success">
            {formatMoney(summary.total_collected, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Posted payments across issued bills</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Accounts Receivable (AR Balance)</span>
            <Wallet aria-hidden="true" className="size-4 text-warning" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.total_ar_balance, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            Outstanding customer balances
          </p>
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-danger/40 bg-danger/10 text-danger"
              : "border-success/40 bg-success/10 text-success"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "error" ? (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-surface/40"
            aria-label="Dismiss notification"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}

      {/* Search, Filters & Create Action Bar */}
      <section
        aria-label="Filter and create invoices"
        className="rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor={`${baseId}-search`}
                className="mb-1.5 block body-6 font-medium text-fg"
              >
                Search Bills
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
                  placeholder="INV-0001, JO-0001, customer..."
                  className="min-h-11 w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 body-4 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <Combobox
              label="Document Type"
              allLabel="All Document Types"
              options={DOC_TYPE_OPTIONS}
              value={docTypeFilter ? (DOC_TYPE_TO_LABEL[docTypeFilter as InvoiceDocumentType] ?? "") : ""}
              onChange={(label) => {
                const next = label ? (LABEL_TO_DOC_TYPE[label] ?? "") : "";
                setDocTypeFilter(next);
                applyFilters({ document_type: next, page: 1 });
              }}
              placeholder="Filter document type"
            />

            <Combobox
              label="Payment / Issue Status"
              allLabel="All Statuses"
              options={STATUS_OPTIONS}
              value={statusFilter ? (STATUS_TO_LABEL[statusFilter as InvoiceStatus] ?? "") : ""}
              onChange={(label) => {
                const next = label ? (LABEL_TO_STATUS[label] ?? "") : "";
                setStatusFilter(next);
                applyFilters({ status: next, page: 1 });
              }}
              placeholder="Filter status"
            />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetCreateForm();
                setCreateOpen(true);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover"
            >
              <Plus aria-hidden="true" className="size-4" />
              <span>Create Job Order / Invoice</span>
            </button>
          </div>
        </div>
      </section>

      {/* Error State */}
      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/40 bg-surface p-8 text-center"
        >
          <AlertCircle aria-hidden="true" className="size-8 text-danger" />
          <p className="title-3 font-semibold text-fg">Unable to load job orders &amp; invoices</p>
          <p className="body-6 text-fg-muted">{error}</p>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : invoices.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface p-10 text-center">
          <FileText aria-hidden="true" className="size-8 text-accent-strong" />
          <p className="title-3 font-semibold text-fg">No job orders or invoices found</p>
          <p className="max-w-md body-6 text-fg-muted">
            Create your first customer job order or invoice combining AC unit sales, servicing labor,
            and parts to generate an initial Accounts Receivable balance.
          </p>
          <button
            type="button"
            onClick={() => {
              resetCreateForm();
              setCreateOpen(true);
            }}
            className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover"
          >
            <Plus aria-hidden="true" className="size-4" />
            <span>Create Job Order / Invoice</span>
          </button>
        </div>
      ) : (
        /* Invoice Table */
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm dark:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60 caption-1 text-fg-muted">
                  <th className="px-4 py-3">Document #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Issue / Due Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total Billed</th>
                  <th className="px-4 py-3 text-right">AR Balance Due</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border body-6">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-fg">{inv.invoice_number}</p>
                      <p className="caption-5 text-fg-muted">
                        {DOCUMENT_TYPE_LABELS[inv.document_type]} &middot; {inv.item_count}{" "}
                        {inv.item_count === 1 ? "line" : "lines"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-fg">{inv.customer_name}</p>
                      <p className="caption-5 text-fg-muted">
                        {inv.customer_code}
                        {inv.customer_phone ? ` • ${inv.customer_phone}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-fg tabular-nums">
                        {formatDate(inv.issue_date, timezone)}
                      </p>
                      <p className="caption-5 text-fg-muted tabular-nums">
                        {inv.due_date ? `Due ${formatDate(inv.due_date, timezone)}` : "Due on receipt"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">{statusBadge(inv.status)}</td>
                    <td className="px-4 py-3.5 text-right align-top font-semibold tabular-nums text-fg">
                      {formatMoney(inv.total_amount, inv.currency || currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <span
                        className={`font-bold tabular-nums ${
                          inv.balance_due > 0 && inv.status !== "draft" && inv.status !== "void"
                            ? "text-warning"
                            : "text-fg-muted"
                        }`}
                      >
                        {formatMoney(inv.balance_due, inv.currency || currency)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <div className="flex items-center justify-end gap-2">
                        {(inv.status === "issued" || inv.status === "partially_paid") &&
                          inv.balance_due > 0 && (
                            <button
                              type="button"
                              onClick={() => setPaymentTarget(inv)}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 caption-5 font-semibold text-on-primary hover:bg-primary-hover"
                            >
                              <CreditCard aria-hidden="true" className="size-3.5" />
                              <span>Post Payment</span>
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => openInvoiceDetail(inv)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 caption-5 font-semibold text-fg hover:bg-surface-muted"
                        >
                          <Eye aria-hidden="true" className="size-3.5 text-accent-strong" />
                          <span>View</span>
                        </button>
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

      {/* Create Job Order / Invoice Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-create-title`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 id={`${baseId}-create-title`} className="title-2 font-semibold text-fg">
                  Create Job Order / Invoice
                </h2>
                <p className="caption-5 text-fg-muted">
                  Combine AC unit sales, servicing labor, and parts into a customer bill.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
                aria-label="Close modal"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateSubmit}
              className="flex flex-1 flex-col gap-5 overflow-y-auto p-6"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <Combobox
                    label="Customer"
                    allLabel="Select customer"
                    options={customerMap.labels}
                    value={customerId ? (customerMap.idToLabel[customerId] ?? "") : ""}
                    onChange={(label) =>
                      setCustomerId(label ? (customerMap.labelToId[label] ?? 0) : 0)
                    }
                    placeholder="Search customer"
                  />
                  {fieldErrors.customer_id && (
                    <p className="mt-1 caption-5 text-danger">{fieldErrors.customer_id}</p>
                  )}
                </div>

                <div>
                  <Combobox
                    label="Document Type"
                    allLabel={DOC_TYPE_TO_LABEL.invoice}
                    options={DOC_TYPE_OPTIONS}
                    value={DOC_TYPE_TO_LABEL[documentType]}
                    onChange={(label) =>
                      setDocumentType(LABEL_TO_DOC_TYPE[label] ?? "invoice")
                    }
                    placeholder="Filter document type"
                  />
                </div>

                <div>
                  <Combobox
                    label="Initial Status"
                    allLabel={INITIAL_STATUS_TO_LABEL.issued}
                    options={INITIAL_STATUS_OPTIONS}
                    value={INITIAL_STATUS_TO_LABEL[initialStatus]}
                    onChange={(label) =>
                      setInitialStatus(LABEL_TO_INITIAL_STATUS[label] ?? "issued")
                    }
                    placeholder="Filter status"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-issue-date`}
                    className="mb-1.5 block body-6 font-medium text-fg"
                  >
                    Issue Date <span className="text-danger">*</span>
                  </label>
                  <input
                    id={`${baseId}-issue-date`}
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 body-4 text-fg"
                  />
                  {fieldErrors.issue_date && (
                    <p className="mt-1 caption-5 text-danger">{fieldErrors.issue_date}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-due-date`}
                    className="mb-1.5 block body-6 font-medium text-fg"
                  >
                    Due Date (Optional)
                  </label>
                  <input
                    id={`${baseId}-due-date`}
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 body-4 text-fg"
                  />
                  {fieldErrors.due_date && (
                    <p className="mt-1 caption-5 text-danger">{fieldErrors.due_date}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-tax-amount`}
                    className="mb-1.5 block body-6 font-medium text-fg"
                  >
                    Tax / VAT Amount ({currency})
                  </label>
                  <input
                    id={`${baseId}-tax-amount`}
                    type="number"
                    step="0.01"
                    min="0"
                    value={taxAmount}
                    onChange={(e) => setTaxAmount(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 body-4 text-fg tabular-nums"
                  />
                </div>
              </div>

              {/* Dynamic Line Items Editor */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="title-3 font-semibold text-fg">Billable Line Items</h3>
                    <p className="caption-5 text-fg-muted">
                      Add AC unit sales, servicing labor, or parts &amp; freon charges.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addLineItem("unit_sale")}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 caption-5 font-semibold text-fg hover:bg-surface-muted"
                    >
                      <Plus aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>Add AC Unit Sale</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addLineItem("service")}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 caption-5 font-semibold text-fg hover:bg-surface-muted"
                    >
                      <Plus aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>Add Servicing</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addLineItem("parts")}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 caption-5 font-semibold text-fg hover:bg-surface-muted"
                    >
                      <Plus aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>Add Parts / Freon</span>
                    </button>
                  </div>
                </div>

                {fieldErrors.items && (
                  <p role="alert" className="caption-5 text-danger">
                    {fieldErrors.items}
                  </p>
                )}

                <div className="flex flex-col gap-3">
                  {lineItems.map((line, idx) => (
                    <div
                      key={line.key}
                      className="rounded-xl border border-border bg-surface-muted/40 p-4"
                    >
                      <div className="grid gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-3">
                          <Combobox
                            label={`Line ${idx + 1} Category`}
                            allLabel={ITEM_TYPE_TO_LABEL.service}
                            options={ITEM_TYPE_OPTIONS}
                            value={ITEM_TYPE_TO_LABEL[line.item_type]}
                            onChange={(label) =>
                              updateLineItem(idx, {
                                item_type: LABEL_TO_ITEM_TYPE[label] ?? "service",
                              })
                            }
                            placeholder="Filter category"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`${baseId}-line-desc-${idx}`}
                            className="mb-1.5 block body-6 font-medium text-fg"
                          >
                            Description <span className="text-danger">*</span>
                          </label>
                          <input
                            id={`${baseId}-line-desc-${idx}`}
                            type="text"
                            required
                            value={line.description}
                            onChange={(e) =>
                              updateLineItem(idx, { description: e.target.value })
                            }
                            placeholder="e.g., Daikin 1.5HP Split Inverter or PMS Cleaning"
                            className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 body-4 text-fg"
                          />
                        </div>

                        <div className="sm:col-span-1">
                          <label
                            htmlFor={`${baseId}-line-qty-${idx}`}
                            className="mb-1.5 block body-6 font-medium text-fg"
                          >
                            Qty
                          </label>
                          <input
                            id={`${baseId}-line-qty-${idx}`}
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={line.quantity}
                            onChange={(e) => updateLineItem(idx, { quantity: e.target.value })}
                            className="min-h-11 w-full rounded-lg border border-border bg-surface px-2.5 py-2 body-4 text-fg tabular-nums"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`${baseId}-line-price-${idx}`}
                            className="mb-1.5 block body-6 font-medium text-fg"
                          >
                            Unit Price
                          </label>
                          <input
                            id={`${baseId}-line-price-${idx}`}
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={line.unit_price}
                            onChange={(e) =>
                              updateLineItem(idx, { unit_price: e.target.value })
                            }
                            placeholder="0.00"
                            className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 body-4 text-fg tabular-nums"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`${baseId}-line-disc-${idx}`}
                            className="mb-1.5 block body-6 font-medium text-fg"
                          >
                            Discount
                          </label>
                          <input
                            id={`${baseId}-line-disc-${idx}`}
                            type="number"
                            step="0.01"
                            min="0"
                            value={line.discount_amount}
                            onChange={(e) =>
                              updateLineItem(idx, { discount_amount: e.target.value })
                            }
                            className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 body-4 text-fg tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5">
                        <span className="caption-5 text-fg-muted">
                          Line {idx + 1} Total:{" "}
                          <strong className="font-semibold tabular-nums text-fg">
                            {formatMoney(computedTotals.lineTotals[idx] ?? 0, currency)}
                          </strong>
                        </span>
                        {lineItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLineItem(idx)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 py-1 caption-5 font-semibold text-danger hover:bg-danger/10"
                          >
                            <Trash2 aria-hidden="true" className="size-3.5" />
                            <span>Remove Line</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes & Totals Summary */}
              <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${baseId}-notes`}
                    className="mb-1.5 block body-6 font-medium text-fg"
                  >
                    Job Order / Invoice Notes
                  </label>
                  <textarea
                    id={`${baseId}-notes`}
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Warranty terms, payment instructions, or technician notes..."
                    className="w-full rounded-lg border border-border bg-surface p-3 body-4 text-fg"
                  />
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-border bg-surface-muted/50 p-4">
                  <dl className="space-y-1.5 body-6">
                    <div className="flex items-center justify-between">
                      <dt className="text-fg-muted">Subtotal</dt>
                      <dd className="font-medium tabular-nums text-fg">
                        {formatMoney(computedTotals.subtotal, currency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-fg-muted">Total Discount</dt>
                      <dd className="font-medium tabular-nums text-fg">
                        -{formatMoney(computedTotals.discountTotal, currency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-fg-muted">Tax / VAT</dt>
                      <dd className="font-medium tabular-nums text-fg">
                        {formatMoney(computedTotals.tax, currency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-border pt-2 title-3 font-bold text-fg">
                      <dt>Total Amount</dt>
                      <dd className="tabular-nums">
                        {formatMoney(computedTotals.total, currency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between caption-5 text-warning">
                      <dt className="font-semibold">Initial AR Balance Due</dt>
                      <dd className="font-bold tabular-nums">
                        {formatMoney(computedTotals.balanceDue, currency)}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-4 py-2.5 body-6 font-semibold text-fg hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
                >
                  {isPending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
                  <span>Save {DOCUMENT_TYPE_LABELS[documentType]}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Detail Modal */}
      {detailInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-detail-title`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 id={`${baseId}-detail-title`} className="title-2 font-semibold text-fg">
                    {detailInvoice.invoice_number}
                  </h2>
                  {statusBadge(detailInvoice.status)}
                </div>
                <p className="caption-5 text-fg-muted">
                  {DOCUMENT_TYPE_LABELS[detailInvoice.document_type]} &middot; Billed to{" "}
                  <span className="font-medium text-fg">{detailInvoice.customer_name}</span> (
                  {detailInvoice.customer_code})
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!loadingDetail && (
                  <button
                    type="button"
                    onClick={() => setPrintInvoice(detailInvoice)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 caption-5 font-semibold text-fg hover:bg-surface-muted"
                  >
                    <Printer aria-hidden="true" className="size-4 text-accent-strong" />
                    <span>Print Service Charge Invoice</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailInvoice(null)}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
                  aria-label="Close details"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-6">
              <div className="grid gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 sm:grid-cols-3 body-6">
                <div>
                  <p className="caption-5 text-fg-muted">Issue Date</p>
                  <p className="font-semibold text-fg tabular-nums">
                    {formatDate(detailInvoice.issue_date, timezone)}
                  </p>
                </div>
                <div>
                  <p className="caption-5 text-fg-muted">Due Date</p>
                  <p className="font-semibold text-fg tabular-nums">
                    {detailInvoice.due_date
                      ? formatDate(detailInvoice.due_date, timezone)
                      : "Due on receipt"}
                  </p>
                </div>
                <div>
                  <p className="caption-5 text-fg-muted">Outstanding AR Balance</p>
                  <p className="font-bold text-warning tabular-nums">
                    {formatMoney(detailInvoice.balance_due, detailInvoice.currency || currency)}
                  </p>
                </div>
              </div>

              {loadingDetail ? (
                <div className="flex items-center justify-center gap-2 py-8 body-6 text-fg-muted">
                  <Loader2 aria-hidden="true" className="size-5 animate-spin text-accent-strong" />
                  <span>Loading itemized line items...</span>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-border">
                  <table className="w-full border-collapse text-left body-6">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted/60 caption-1 text-fg-muted">
                        <th className="px-4 py-2.5">Category</th>
                        <th className="px-4 py-2.5">Description</th>
                        <th className="px-4 py-2.5 text-right">Qty</th>
                        <th className="px-4 py-2.5 text-right">Unit Price</th>
                        <th className="px-4 py-2.5 text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(detailInvoice.items ?? []).map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2.5 font-medium text-fg">
                            {INVOICE_ITEM_TYPE_LABELS[item.item_type]}
                          </td>
                          <td className="px-4 py-2.5 text-fg">{item.description}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-fg">
                            {item.quantity}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-fg">
                            {formatMoney(item.unit_price, detailInvoice.currency || currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-fg">
                            {formatMoney(item.line_total, detailInvoice.currency || currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="body-6 text-fg-muted">
                  {detailInvoice.notes && (
                    <div className="rounded-xl border border-border bg-surface-muted/30 p-3">
                      <p className="caption-1 text-fg">Notes</p>
                      <p className="mt-1">{detailInvoice.notes}</p>
                    </div>
                  )}
                </div>

                <dl className="space-y-1.5 rounded-xl border border-border bg-surface-muted/50 p-4 body-6">
                  <div className="flex items-center justify-between">
                    <dt className="text-fg-muted">Subtotal</dt>
                    <dd className="tabular-nums text-fg">
                      {formatMoney(detailInvoice.subtotal, detailInvoice.currency || currency)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-fg-muted">Discount</dt>
                    <dd className="tabular-nums text-fg">
                      -
                      {formatMoney(
                        detailInvoice.discount_total ?? 0,
                        detailInvoice.currency || currency,
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-fg-muted">Tax / VAT</dt>
                    <dd className="tabular-nums text-fg">
                      {formatMoney(detailInvoice.tax_total ?? 0, detailInvoice.currency || currency)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-2 font-bold text-fg">
                    <dt>Total Billed</dt>
                    <dd className="tabular-nums">
                      {formatMoney(detailInvoice.total_amount, detailInvoice.currency || currency)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-success">
                    <dt>Amount Paid</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatMoney(detailInvoice.amount_paid, detailInvoice.currency || currency)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-2 font-bold text-warning">
                    <dt>AR Balance Due</dt>
                    <dd className="tabular-nums">
                      {formatMoney(detailInvoice.balance_due, detailInvoice.currency || currency)}
                    </dd>
                  </div>
                </dl>
              </div>

              {(detailInvoice.payments ?? []).length > 0 && (
                <div className="flex flex-col gap-2">
                  <h3 className="title-4 font-semibold text-fg">Posted AR Payments</h3>
                  <div className="overflow-hidden rounded-xl border border-border">
                    <table className="w-full border-collapse text-left body-6">
                      <thead>
                        <tr className="border-b border-border bg-surface-muted/60 caption-1 text-fg-muted">
                          <th className="px-4 py-2">Date</th>
                          <th className="px-4 py-2">Method</th>
                          <th className="px-4 py-2">OR / AR #</th>
                          <th className="px-4 py-2">Reference #</th>
                          <th className="px-4 py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {(detailInvoice.payments ?? []).map((pay) => (
                          <tr key={pay.id}>
                            <td className="px-4 py-2 tabular-nums text-fg">
                              {formatDate(pay.payment_date, timezone)}
                            </td>
                            <td className="px-4 py-2 font-medium text-fg">
                              {PAYMENT_METHOD_LABELS[pay.method]}
                            </td>
                            <td className="px-4 py-2 text-fg">{pay.or_number || "—"}</td>
                            <td className="px-4 py-2 text-fg">{pay.reference_number || "—"}</td>
                            <td className="px-4 py-2 text-right font-semibold tabular-nums text-success">
                              {formatMoney(pay.amount, pay.currency || currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-6 py-4">
              <div className="flex items-center gap-2">
                {(detailInvoice.status === "issued" || detailInvoice.status === "partially_paid") &&
                  detailInvoice.balance_due > 0 && (
                    <button
                      type="button"
                      onClick={() => setPaymentTarget(detailInvoice)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 body-6 font-semibold text-on-primary hover:bg-primary-hover"
                    >
                      <CreditCard aria-hidden="true" className="size-4" />
                      <span>Post Payment</span>
                    </button>
                  )}
                {detailInvoice.status === "draft" && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleStatusTransition(detailInvoice, "issued")}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 body-6 font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
                  >
                    <Send aria-hidden="true" className="size-4" />
                    <span>Issue Document</span>
                  </button>
                )}
                {canVoid &&
                  detailInvoice.status !== "void" &&
                  detailInvoice.amount_paid <= 0 && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleStatusTransition(detailInvoice, "void")}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger/40 px-4 py-2 body-6 font-semibold text-danger hover:bg-danger/10 disabled:opacity-50"
                    >
                      <Ban aria-hidden="true" className="size-4" />
                      <span>Void Document</span>
                    </button>
                  )}
              </div>

              <button
                type="button"
                onClick={() => setDetailInvoice(null)}
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-4 py-2 body-6 font-semibold text-fg hover:bg-surface-muted"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {paymentTarget && (
        <PostPaymentModal
          slug={slug}
          currency={currency}
          invoices={invoices}
          initialInvoice={paymentTarget}
          onClose={() => setPaymentTarget(null)}
          onSuccess={({ payment, invoice }) => {
            setPaymentTarget(null);
            if (detailInvoice && detailInvoice.id === invoice.id) {
              setDetailInvoice(invoice);
            }
            setFeedback({
              type: "success",
              message: `Posted ${PAYMENT_METHOD_LABELS[payment.method]} payment of ${formatMoney(payment.amount, payment.currency || currency)} to ${invoice.invoice_number}. Remaining AR balance: ${formatMoney(invoice.balance_due, invoice.currency || currency)}.`,
            });
            router.refresh();
          }}
        />
      )}

      {printInvoice && (
        <InvoicePrintPreview
          invoice={printInvoice}
          businessName={businessName}
          paymentTerms={
            customers.find((c) => c.id === printInvoice.customer_id)?.payment_terms ?? null
          }
          timeZone={timezone}
          onClose={() => setPrintInvoice(null)}
        />
      )}
    </div>
  );
}
