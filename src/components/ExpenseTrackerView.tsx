"use client";

import {
  AlertCircle,
  BookOpen,
  Building2,
  CheckCircle2,
  CreditCard,
  Fuel,
  Image as ImageIcon,
  Landmark,
  Loader2,
  Package,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { Combobox } from "@/components/ui/Combobox";
import { ImageUploadPreview } from "@/components/ui/ImageUploadPreview";
import { type BankAccount, bankAccountName } from "@/lib/bank-accounts";
import { COA_TYPE_LABELS, type CoaAccount } from "@/lib/coa";
import type { PaginationMeta } from "@/lib/crm";
import {
  createExpenseAction,
  deleteExpenseAction,
  updateExpenseAction,
  uploadExpenseReceiptAction,
} from "@/lib/expense-actions";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_PAYMENT_METHOD_LABELS,
  type ExpenseCategory,
  type ExpenseFilters,
  type ExpensePaymentMethod,
  type ExpenseSummary,
  type TenantExpense,
} from "@/lib/expenses";
import { formatDate, formatMoney, todayInTimeZone } from "@/lib/format";

const CATEGORY_ENTRIES: [ExpenseCategory, string][] = [
  ["cogs_parts", "COGS & Parts / Freon"],
  ["fuel_field_ops", "Fuel & Field Ops"],
  ["overhead", "Overhead & Utilities"],
];
const CATEGORY_OPTIONS = CATEGORY_ENTRIES.map(([, label]) => label);
const LABEL_TO_CATEGORY = Object.fromEntries(
  CATEGORY_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, ExpenseCategory>;
const CATEGORY_TO_LABEL = Object.fromEntries(CATEGORY_ENTRIES) as Record<ExpenseCategory, string>;

const PAYMENT_METHOD_ENTRIES: [ExpensePaymentMethod, string][] = [
  ["cash", "Cash"],
  ["gcash", "GCash"],
  ["maya", "Maya"],
  ["bank_transfer", "Bank Transfer"],
  ["check", "Check"],
  ["credit_card", "Credit Card"],
  ["other", "Other"],
];
const PAYMENT_METHOD_OPTIONS = PAYMENT_METHOD_ENTRIES.map(([, label]) => label);
const LABEL_TO_METHOD = Object.fromEntries(
  PAYMENT_METHOD_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, ExpensePaymentMethod>;
const METHOD_TO_LABEL = Object.fromEntries(PAYMENT_METHOD_ENTRIES) as Record<
  ExpensePaymentMethod,
  string
>;

const COA_TYPE_SORT_ORDER: Record<string, number> = {
  cogs: 0,
  expense: 1,
  asset: 2,
  liability: 3,
  equity: 4,
  revenue: 5,
};

function formatCoaOption(acc: CoaAccount): string {
  return `${acc.code} — ${acc.name} (${COA_TYPE_LABELS[acc.account_type]})`;
}

export interface ExpenseTrackerViewProps {
  slug: string;
  basePath: string;
  timezone: string;
  currency: string;
  canDelete: boolean;
  expenses: TenantExpense[];
  coaAccounts?: CoaAccount[];
  /** Null when the accounts could not be loaded. */
  bankAccounts: BankAccount[] | null;
  bankAccountsUrl: string;
  meta: PaginationMeta;
  summary: ExpenseSummary;
  filters: ExpenseFilters;
  error: string | null;
}

export function ExpenseTrackerView({
  slug,
  basePath,
  timezone,
  currency,
  canDelete,
  expenses,
  coaAccounts = [],
  bankAccounts,
  bankAccountsUrl,
  meta,
  summary,
  filters,
  error,
}: ExpenseTrackerViewProps) {
  const router = useRouter();
  const baseId = useId();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );

  const [query, setQuery] = useState(filters.q ?? "");
  const [categoryFilter, setCategoryFilter] = useState(filters.category ?? "");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState(filters.payment_method ?? "");
  const [dateFrom, setDateFrom] = useState(filters.date_from ?? "");
  const [dateTo, setDateTo] = useState(filters.date_to ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sortedCoaAccounts = useMemo(
    () =>
      [...coaAccounts].sort((a, b) => {
        const orderA = COA_TYPE_SORT_ORDER[a.account_type] ?? 9;
        const orderB = COA_TYPE_SORT_ORDER[b.account_type] ?? 9;
        if (orderA !== orderB) return orderA - orderB;
        return a.code.localeCompare(b.code);
      }),
    [coaAccounts],
  );
  const coaOptions = useMemo(
    () => sortedCoaAccounts.map((acc) => formatCoaOption(acc)),
    [sortedCoaAccounts],
  );
  const labelToCoaId = useMemo(
    () => new Map(sortedCoaAccounts.map((acc) => [formatCoaOption(acc), acc.id])),
    [sortedCoaAccounts],
  );
  const coaIdToLabel = useMemo(
    () => new Map(sortedCoaAccounts.map((acc) => [acc.id, formatCoaOption(acc)])),
    [sortedCoaAccounts],
  );

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TenantExpense | null>(null);
  const todayIso = todayInTimeZone(timezone);
  const [expenseDate, setExpenseDate] = useState(todayIso);
  const [category, setCategory] = useState<ExpenseCategory>("cogs_parts");
  const [coaAccountId, setCoaAccountId] = useState<number | null>(null);
  const [subcategory, setSubcategory] = useState("");
  const [description, setDescription] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<ExpensePaymentMethod | "">("cash");
  const [bankAccountId, setBankAccountId] = useState<number | null>(null);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Active accounts, plus the one already on the expense being edited even if it was since deactivated or removed.
  const bankLabels: Record<string, string> = Object.fromEntries(
    (bankAccounts ?? [])
      .filter((b) => b.is_active)
      .map((b) => [String(b.id), `${bankAccountName(b.bank_name, b.account_last4)} (${b.account_name})`]),
  );
  if (editing?.bank_account_id && !bankLabels[editing.bank_account_id]) {
    const name = bankAccountName(editing.bank_name ?? "", editing.bank_account_last4 ?? "");
    bankLabels[editing.bank_account_id] = bankAccounts ? `${name} (no longer active)` : name;
  }

  // Receipt Preview Modal
  const [previewExpense, setPreviewExpense] = useState<TenantExpense | null>(null);

  useEffect(() => {
    if (!modalOpen && !previewExpense) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (previewExpense) {
        setPreviewExpense(null);
      } else if (modalOpen) {
        setModalOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, previewExpense]);

  function applyFilters(next: {
    q?: string;
    category?: string;
    payment_method?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
  }) {
    const qs = new URLSearchParams();
    const q = (next.q ?? query).trim();
    const cat = next.category ?? categoryFilter;
    const pm = next.payment_method ?? paymentMethodFilter;
    const df = next.date_from ?? dateFrom;
    const dt = next.date_to ?? dateTo;
    const pg = next.page ?? 1;

    if (q) qs.set("q", q);
    if (cat) qs.set("category", cat);
    if (pm) qs.set("payment_method", pm);
    if (df) qs.set("date_from", df);
    if (dt) qs.set("date_to", dt);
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

  function openCreate() {
    setEditing(null);
    setExpenseDate(todayIso);
    setCategory("cogs_parts");
    setCoaAccountId(null);
    setSubcategory("");
    setDescription("");
    setSupplierName("");
    setAmount("");
    setPaymentMethod("cash");
    setBankAccountId(null);
    setReferenceNumber("");
    setReceiptFile(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(exp: TenantExpense) {
    setEditing(exp);
    setExpenseDate(exp.expense_date);
    setCategory(exp.category);
    setCoaAccountId(exp.coa_account_id);
    setSubcategory(exp.subcategory ?? "");
    setDescription(exp.description);
    setSupplierName(exp.supplier_name ?? "");
    setAmount(String(exp.amount));
    setPaymentMethod(exp.payment_method ?? "");
    setBankAccountId(exp.bank_account_id);
    setReferenceNumber(exp.reference_number ?? "");
    setReceiptFile(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    const payload = {
      expense_date: expenseDate,
      category,
      coa_account_id: coaAccountId,
      subcategory: subcategory.trim() || null,
      description: description.trim(),
      supplier_name: supplierName.trim() || null,
      amount: Number(amount) || 0,
      payment_method: paymentMethod || null,
      bank_account_id: bankAccountId,
      reference_number: referenceNumber.trim() || null,
    };

    startTransition(async () => {
      const res = editing
        ? await updateExpenseAction(slug, editing.id, payload)
        : await createExpenseAction(slug, payload);

      if (!res.ok || !res.expense) {
        setFieldErrors(res.fieldErrors);
        setFeedback({ type: "error", message: res.error ?? "Unable to save expense." });
        return;
      }

      if (receiptFile) {
        const fd = new FormData();
        fd.append("receipt", receiptFile);
        const uploadRes = await uploadExpenseReceiptAction(slug, res.expense.id, fd);
        if (!uploadRes.ok) {
          setModalOpen(false);
          setFeedback({
            type: "error",
            message: `Saved expense, but receipt upload failed: ${uploadRes.error}`,
          });
          router.refresh();
          return;
        }
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        message: editing
          ? `Updated expense "${res.expense.description}" (${formatMoney(res.expense.amount, currency)}).`
          : `Recorded expense "${res.expense.description}" (${formatMoney(res.expense.amount, currency)}).`,
      });
      router.refresh();
    });
  }

  function handleDelete(exp: TenantExpense) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteExpenseAction(slug, exp.id);
      if (res.ok) {
        setFeedback({ type: "success", message: `Deleted expense "${exp.description}".` });
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.error ?? "Unable to delete expense." });
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Category KPI Cards */}
      <section aria-label="Expense category totals" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Total Expenses</span>
            <Receipt aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.total_expenses, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">
            {summary.expense_count} recorded {summary.expense_count === 1 ? "entry" : "entries"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">COGS &amp; Parts</span>
            <Package aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.cogs_parts_total, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Units, copper, freon &amp; parts</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Fuel &amp; Field Ops</span>
            <Fuel aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.fuel_field_ops_total, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Fuel, tolls, parking &amp; tools</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 text-fg-muted">
            <span className="caption-1">Overhead</span>
            <Building2 aria-hidden="true" className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 heading-4 font-bold tabular-nums text-fg">
            {formatMoney(summary.overhead_total, currency)}
          </p>
          <p className="mt-1 caption-5 text-fg-muted">Rent, utilities &amp; payroll</p>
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

      {/* Search, Category, Date Range & Add Button */}
      <section
        aria-label="Filter expenses"
        className="rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor={`${baseId}-search`} className="mb-1.5 block title-4 text-fg">
                Search Expenses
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
                  placeholder="Supplier, GL code, item, ref #..."
                  className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-3 pl-9 body-3 text-fg placeholder:text-fg-subtle focus-visible:outline-2"
                />
              </div>
            </div>

            <Combobox
              label="Category"
              allLabel="All Categories"
              options={CATEGORY_OPTIONS}
              value={categoryFilter ? (CATEGORY_TO_LABEL[categoryFilter as ExpenseCategory] ?? "") : ""}
              onChange={(label) => {
                const next = label ? (LABEL_TO_CATEGORY[label] ?? "") : "";
                setCategoryFilter(next);
                applyFilters({ category: next, page: 1 });
              }}
              placeholder="Filter category"
            />

            <Combobox
              label="Payment Method"
              allLabel="All Methods"
              options={PAYMENT_METHOD_OPTIONS}
              value={
                paymentMethodFilter
                  ? (METHOD_TO_LABEL[paymentMethodFilter as ExpensePaymentMethod] ?? "")
                  : ""
              }
              onChange={(label) => {
                const next = label ? (LABEL_TO_METHOD[label] ?? "") : "";
                setPaymentMethodFilter(next);
                applyFilters({ payment_method: next, page: 1 });
              }}
              placeholder="Filter method"
            />

            <div>
              <label htmlFor={`${baseId}-from`} className="mb-1.5 block title-4 text-fg">
                From Date
              </label>
              <input
                id={`${baseId}-from`}
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  applyFilters({ date_from: e.target.value, page: 1 });
                }}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg focus-visible:outline-2"
              />
            </div>

            <div>
              <label htmlFor={`${baseId}-to`} className="mb-1.5 block title-4 text-fg">
                To Date
              </label>
              <input
                id={`${baseId}-to`}
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  applyFilters({ date_to: e.target.value, page: 1 });
                }}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg focus-visible:outline-2"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover"
            >
              <Plus aria-hidden="true" className="size-4" />
              <span>Record Expense</span>
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/40 bg-surface p-8 text-center"
        >
          <AlertCircle aria-hidden="true" className="size-8 text-danger" />
          <p className="title-3 font-semibold text-fg">Unable to load expenses</p>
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
      ) : expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface p-10 text-center">
          <Receipt aria-hidden="true" className="size-8 text-accent-strong" />
          <p className="title-3 font-semibold text-fg">No expenses recorded</p>
          <p className="max-w-md body-6 text-fg-muted">
            Log parts purchases, field fuel, and overhead expenses with supplier receipt photos to
            track true Net Income.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 body-6 font-semibold text-on-primary hover:bg-primary-hover"
          >
            <Plus aria-hidden="true" className="size-4" />
            <span>Record First Expense</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm dark:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60 caption-1 text-fg-muted">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Category &amp; GL Account</th>
                  <th className="px-4 py-3">Description &amp; Supplier</th>
                  <th className="px-4 py-3">Payment Method</th>
                  <th className="px-4 py-3">Receipt</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border body-6">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3.5 align-top font-medium tabular-nums text-fg">
                      {formatDate(exp.expense_date, timezone)}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-flex items-center rounded-full bg-surface-muted px-2.5 py-0.5 caption-5 font-semibold text-fg">
                        {EXPENSE_CATEGORY_LABELS[exp.category]}
                      </span>
                      {exp.coa_code && exp.coa_name && (
                        <p className="mt-1.5 inline-flex items-center gap-1 caption-5 font-medium text-accent-strong">
                          <BookOpen aria-hidden="true" className="size-3.5 shrink-0" />
                          <span>
                            {exp.coa_code} &middot; {exp.coa_name}
                          </span>
                        </p>
                      )}
                      {exp.subcategory && (
                        <p className="mt-1 caption-5 text-fg-muted">{exp.subcategory}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-fg">{exp.description}</p>
                      <p className="caption-5 text-fg-muted">
                        {exp.supplier_name || "No supplier"}
                        {exp.reference_number ? ` • Ref: ${exp.reference_number}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {exp.payment_method ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted/70 px-2.5 py-0.5 caption-5 font-medium text-fg">
                          <CreditCard aria-hidden="true" className="size-3 text-accent-strong" />
                          <span>{EXPENSE_PAYMENT_METHOD_LABELS[exp.payment_method]}</span>
                        </span>
                      ) : (
                        <span className="caption-5 text-fg-muted">—</span>
                      )}
                      {exp.bank_name && exp.bank_account_last4 && (
                        <p className="mt-1.5 flex items-start gap-1 caption-5 text-fg-muted">
                          <Landmark aria-hidden="true" className="size-3.5 shrink-0" />
                          <span>{bankAccountName(exp.bank_name, exp.bank_account_last4)}</span>
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {exp.receipt_path ? (
                        <button
                          type="button"
                          onClick={() => setPreviewExpense(exp)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 caption-5 font-semibold text-accent-strong hover:bg-surface-muted"
                        >
                          <ImageIcon aria-hidden="true" className="size-3.5" />
                          <span>View Receipt</span>
                        </button>
                      ) : (
                        <span className="caption-5 text-fg-muted">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-bold tabular-nums text-fg">
                      {formatMoney(exp.amount, exp.currency || currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(exp)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 caption-5 font-semibold text-fg hover:bg-surface-muted"
                        >
                          <Pencil aria-hidden="true" className="size-3.5 text-accent-strong" />
                          <span>Edit</span>
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(exp)}
                            disabled={isPending}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-danger/30 px-2.5 py-1 caption-5 font-semibold text-danger hover:bg-danger/10"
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

      {/* Create / Edit Expense Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-modal-title`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 id={`${baseId}-modal-title`} className="title-2 font-semibold text-fg">
                  {editing ? "Edit Expense" : "Record Business Expense"}
                </h2>
                <p className="caption-5 text-fg-muted">
                  Categorize operational expenses and optionally attach a supplier receipt image.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
                aria-label="Close modal"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-1 flex-col gap-4 overflow-y-auto p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${baseId}-date`} className="mb-1.5 block title-4 text-fg">
                    Expense Date <span className="text-danger">*</span>
                  </label>
                  <input
                    id={`${baseId}-date`}
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg"
                  />
                  {fieldErrors.expense_date && (
                    <p className="mt-1 caption-5 text-danger">{fieldErrors.expense_date}</p>
                  )}
                </div>

                <div>
                  <Combobox
                    label="Expense Category"
                    allLabel={CATEGORY_TO_LABEL.cogs_parts}
                    options={CATEGORY_OPTIONS}
                    value={CATEGORY_TO_LABEL[category]}
                    onChange={(label) =>
                      setCategory(LABEL_TO_CATEGORY[label] ?? "cogs_parts")
                    }
                    placeholder="Filter category"
                  />
                </div>

                {coaOptions.length > 0 && (
                  <div className="sm:col-span-2">
                    <Combobox
                      label="Chart of Accounts (GL Account)"
                      allLabel="Select GL account (optional)"
                      options={coaOptions}
                      value={coaAccountId ? (coaIdToLabel.get(coaAccountId) ?? "") : ""}
                      onChange={(label) => {
                        setCoaAccountId(label ? (labelToCoaId.get(label) ?? null) : null);
                      }}
                      placeholder="Search GL code or account name (e.g. 5020 Freon, 6020 Fuel)..."
                    />
                    {fieldErrors.coa_account_id && (
                      <p className="mt-1 caption-5 text-danger">{fieldErrors.coa_account_id}</p>
                    )}
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label htmlFor={`${baseId}-desc`} className="mb-1.5 block title-4 text-fg">
                    Description <span className="text-danger">*</span>
                  </label>
                  <input
                    id={`${baseId}-desc`}
                    type="text"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g., 2 Tanks R32 Refrigerant or Service Van Fuel"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg"
                  />
                  {fieldErrors.description && (
                    <p className="mt-1 caption-5 text-danger">{fieldErrors.description}</p>
                  )}
                </div>

                <div>
                  <label htmlFor={`${baseId}-supplier`} className="mb-1.5 block title-4 text-fg">
                    Supplier / Vendor Name
                  </label>
                  <input
                    id={`${baseId}-supplier`}
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="e.g., CoolParts Trading PH"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg"
                  />
                </div>

                <div>
                  <label htmlFor={`${baseId}-subcat`} className="mb-1.5 block title-4 text-fg">
                    Subcategory (Optional)
                  </label>
                  <input
                    id={`${baseId}-subcat`}
                    type="text"
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    placeholder="e.g., Refrigerant, Copper Tubing, Diesel"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg"
                  />
                </div>

                <div>
                  <label htmlFor={`${baseId}-amount`} className="mb-1.5 block title-4 text-fg">
                    Amount ({currency}) <span className="text-danger">*</span>
                  </label>
                  <input
                    id={`${baseId}-amount`}
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg tabular-nums"
                  />
                  {fieldErrors.amount && (
                    <p className="mt-1 caption-5 text-danger">{fieldErrors.amount}</p>
                  )}
                </div>

                <div>
                  <Combobox
                    label="Payment Method Used"
                    allLabel="Select payment method"
                    options={PAYMENT_METHOD_OPTIONS}
                    value={paymentMethod ? (METHOD_TO_LABEL[paymentMethod] ?? "") : ""}
                    onChange={(label) =>
                      setPaymentMethod(label ? (LABEL_TO_METHOD[label] ?? "") : "")
                    }
                    placeholder="Filter payment method (Cash, GCash, Maya, Bank...)"
                  />
                  {fieldErrors.payment_method && (
                    <p className="mt-1 caption-5 text-danger">{fieldErrors.payment_method}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <Combobox
                    label="Paid from"
                    allLabel="Select bank account (optional)"
                    options={Object.keys(bankLabels)}
                    optionLabels={bankLabels}
                    value={bankAccountId ? String(bankAccountId) : ""}
                    onChange={(v) => setBankAccountId(v ? Number(v) : null)}
                    placeholder="Search bank or account name"
                  />
                  {fieldErrors.bank_account_id && (
                    <p role="alert" className="mt-1.5 body-6 text-destructive">
                      {fieldErrors.bank_account_id}
                    </p>
                  )}
                  {bankAccounts === null ? (
                    <p className="mt-1.5 body-6 text-fg-muted">
                      Bank accounts could not be loaded. Refresh the page to try again.
                    </p>
                  ) : (
                    bankAccounts.length === 0 && (
                      <p className="mt-1.5 body-6 text-fg-muted">
                        No bank accounts yet.{" "}
                        {canDelete ? (
                          <Link href={bankAccountsUrl} className="text-accent-strong underline underline-offset-4">
                            Add a bank account
                          </Link>
                        ) : (
                          "Ask your business administrator to add one."
                        )}
                      </p>
                    )
                  )}
                </div>

                <div>
                  <label htmlFor={`${baseId}-ref`} className="mb-1.5 block title-4 text-fg">
                    Receipt / SI Reference #
                  </label>
                  <input
                    id={`${baseId}-ref`}
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="e.g., SI-4455"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg"
                  />
                </div>

                <div className="sm:col-span-2">
                  <ImageUploadPreview
                    id={`${baseId}-receipt`}
                    label="Supplier Receipt Image"
                    hint="JPEG, PNG, or WebP up to 5 MB"
                    files={receiptFile ? [receiptFile] : []}
                    multiple={false}
                    onChange={(next) => setReceiptFile(next[0] ?? null)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
                  <span>{editing ? "Save Changes" : "Save Expense"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {previewExpense && previewExpense.receipt_path && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-receipt-title`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 id={`${baseId}-receipt-title`} className="title-2 font-semibold text-fg">
                  Supplier Receipt — {previewExpense.description}
                </h2>
                <p className="caption-5 text-fg-muted">
                  {formatDate(previewExpense.expense_date, timezone)} &middot;{" "}
                  {formatMoney(previewExpense.amount, previewExpense.currency || currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewExpense(null)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
                aria-label="Close receipt preview"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-surface-muted/40 p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/expenses/${previewExpense.id}/receipt`}
                alt={`Supplier receipt for ${previewExpense.description}`}
                className="max-h-[65vh] w-auto rounded-lg border border-border object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
