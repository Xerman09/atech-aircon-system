"use client";

import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import {
  COA_TYPE_LABELS,
  type CoaAccount,
  type CoaAccountType,
  type CoaNormalBalance,
  type CoaSummary,
} from "@/lib/coa";
import { deleteCoaAccountAction, saveCoaAccountAction, seedDefaultCoaAction } from "@/lib/coa-actions";

const ACCOUNT_TYPES: CoaAccountType[] = ["asset", "liability", "equity", "revenue", "cogs", "expense"];
const TYPE_LABEL_TO_KEY: Record<string, CoaAccountType> = {
  Asset: "asset",
  Liability: "liability",
  Equity: "equity",
  Revenue: "revenue",
  "COGS & Direct Cost": "cogs",
  "Operating Expense": "expense",
};

function typeBadgeClasses(type: CoaAccountType): string {
  switch (type) {
    case "asset":
      return "bg-sky-500/10 text-accent-strong border-sky-500/20";
    case "liability":
      return "bg-amber-500/10 text-warning border-amber-500/20";
    case "equity":
      return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20";
    case "revenue":
      return "bg-emerald-500/10 text-success border-emerald-500/20";
    case "cogs":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/20";
    case "expense":
      return "bg-rose-500/10 text-destructive border-rose-500/20";
  }
}

export interface ChartOfAccountsViewProps {
  slug: string;
  basePath: string;
  isAdmin: boolean;
  accounts: CoaAccount[];
  summary: CoaSummary;
  filters: { q: string; type: string };
  error: string | null;
}

export function ChartOfAccountsView({
  slug,
  basePath,
  isAdmin,
  accounts,
  summary,
  filters,
  error,
}: ChartOfAccountsViewProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(filters.q);
  const isFirstRender = useRef(true);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Add/Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CoaAccount | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<CoaAccountType>("expense");
  const [normalBalance, setNormalBalance] = useState<CoaNormalBalance>("debit");
  const [subtype, setSubtype] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function applyFilters(next: { q?: string; type?: string }) {
    const q = next.q !== undefined ? next.q : filters.q;
    const type = next.type !== undefined ? next.type : filters.type;
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (type) qs.set("type", type);
    const url = qs.toString() ? `${basePath}?${qs.toString()}` : basePath;
    startTransition(() => router.replace(url, { scroll: false }));
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (searchInput.trim() !== filters.q) {
        applyFilters({ q: searchInput.trim() });
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  function openNewModal() {
    setEditing(null);
    setCode("");
    setName("");
    setAccountType("expense");
    setNormalBalance("debit");
    setSubtype("");
    setDescription("");
    setIsActive(true);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(acc: CoaAccount) {
    setEditing(acc);
    setCode(acc.code);
    setName(acc.name);
    setAccountType(acc.account_type);
    setNormalBalance(acc.normal_balance);
    setSubtype(acc.subtype ?? "");
    setDescription(acc.description ?? "");
    setIsActive(acc.is_active);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    setFieldErrors({});
    setSaving(true);

    const res = await saveCoaAccountAction(slug, {
      id: editing?.id,
      code: editing ? undefined : code.trim(),
      name: name.trim(),
      account_type: accountType,
      normal_balance: normalBalance,
      subtype: subtype.trim() || null,
      description: description.trim() || null,
      is_active: isActive,
    });
    setSaving(false);

    if (!res.ok || !res.account) {
      setFieldErrors(res.fieldErrors);
      setModalError(res.error ?? "Unable to save GL account.");
      return;
    }

    setModalOpen(false);
    setFeedback({
      type: "success",
      message: editing
        ? `Updated GL ${res.account.code} — ${res.account.name}.`
        : `Added GL ${res.account.code} — ${res.account.name}.`,
    });
    startTransition(() => router.refresh());
  }

  async function handleDelete(acc: CoaAccount) {
    setFeedback(null);
    const res = await deleteCoaAccountAction(slug, acc.id);
    if (!res.ok) {
      setFeedback({ type: "error", message: res.error ?? "Unable to delete GL account." });
      return;
    }
    setFeedback({ type: "success", message: `Removed custom GL account ${acc.code} (${acc.name}).` });
    startTransition(() => router.refresh());
  }

  async function handleRestoreDefaults() {
    setSeeding(true);
    setFeedback(null);
    const res = await seedDefaultCoaAction(slug);
    setSeeding(false);
    if (!res.ok) {
      setFeedback({ type: "error", message: res.error ?? "Unable to restore default Aircon GL accounts." });
      return;
    }
    setFeedback({
      type: "success",
      message:
        res.inserted > 0
          ? `Restored ${res.inserted} default Aircon GL ${res.inserted === 1 ? "account" : "accounts"}.`
          : "All default Aircon GL accounts are already present.",
    });
    startTransition(() => router.refresh());
  }

  const activeTypeLabel = filters.type ? (COA_TYPE_LABELS[filters.type as CoaAccountType] ?? "") : "";

  return (
    <div className="flex flex-col gap-6">
      {/* Category KPI Summary Cards */}
      <section aria-label="GL account summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {ACCOUNT_TYPES.map((type) => {
          const isSelected = filters.type === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => applyFilters({ type: isSelected ? "" : type })}
              className={`flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors ${
                isSelected
                  ? "border-primary bg-primary text-on-primary shadow-sm"
                  : "border-border bg-surface text-fg hover:bg-surface-muted"
              }`}
            >
              <span className={`text-xs font-medium ${isSelected ? "opacity-85" : "text-fg-muted"}`}>
                {COA_TYPE_LABELS[type]}
              </span>
              <span className="heading-5 tabular-nums">{summary.by_type[type] ?? 0}</span>
            </button>
          );
        })}
      </section>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2.5 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-destructive/40 bg-surface text-destructive"
              : "border-success/40 bg-surface text-fg"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
          ) : (
            <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <section aria-label="Filter Chart of Accounts" className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
        <div className="grid gap-4 md:grid-cols-[2fr_1fr_auto] md:items-end">
          <div className="flex flex-col gap-2">
            <label htmlFor="coa-search" className="title-4 text-fg">
              Search GL accounts
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted"
              />
              <input
                id="coa-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by GL code (e.g. 4020), name (Freon, Cleaning), or subtype..."
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-4 pl-10 text-base text-fg placeholder:text-fg-muted"
              />
            </div>
          </div>

          <Combobox
            label="Account Category"
            allLabel="All categories"
            placeholder="Filter category..."
            options={ACCOUNT_TYPES.map((t) => COA_TYPE_LABELS[t])}
            value={activeTypeLabel}
            onChange={(label) => applyFilters({ type: label ? (TYPE_LABEL_TO_KEY[label] ?? "") : "" })}
          />

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleRestoreDefaults()}
                className={buttonClasses("secondary", "md", "disabled:opacity-60")}
              >
                {seeding ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <RotateCcw aria-hidden="true" className="size-4" />}
                <span>Sync Aircon Defaults</span>
              </button>
              <button type="button" onClick={openNewModal} className={buttonClasses("primary", "md")}>
                <Plus aria-hidden="true" className="size-4" />
                <span>Add GL Account</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Error / Empty / Table States */}
      {error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-destructive/40 bg-surface p-8 text-center">
          <AlertCircle aria-hidden="true" className="size-6 text-destructive" />
          <p className="body-3 text-destructive">{error}</p>
          <button type="button" onClick={() => router.refresh()} className={buttonClasses("primary", "sm")}>
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : accounts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface p-10 text-center">
          <BookOpen aria-hidden="true" className="size-8 text-fg-muted" />
          <h2 className="title-2 text-fg">No matching GL accounts</h2>
          <p className="max-w-md body-6 text-fg-muted">
            Adjust your search or category filter, or add a custom GL account for your aircon business.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-sm dark:shadow-none">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-muted/60 text-xs font-semibold uppercase tracking-wider text-fg-muted">
                <th className="px-4 py-3">GL Code</th>
                <th className="px-4 py-3">Account Name &amp; Description</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Normal Balance</th>
                <th className="px-4 py-3">Status</th>
                {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {accounts.map((acc) => (
                <tr key={acc.id} className={`transition-colors hover:bg-surface-muted/40 ${!acc.is_active ? "opacity-60" : ""}`}>
                  <td className="px-4 py-3.5 font-mono text-sm font-bold text-fg tabular-nums">{acc.code}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-fg">{acc.name}</span>
                      {acc.subtype && (
                        <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-fg-muted">
                          {acc.subtype}
                        </span>
                      )}
                      {acc.is_system && (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-accent-strong">
                          Aircon Default
                        </span>
                      )}
                    </div>
                    {acc.description && <p className="mt-0.5 text-xs text-fg-muted">{acc.description}</p>}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${typeBadgeClasses(acc.account_type)}`}>
                      {COA_TYPE_LABELS[acc.account_type]}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 capitalize text-fg-muted">{acc.normal_balance}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                        acc.is_active ? "bg-success/10 text-success" : "bg-surface-muted text-fg-muted"
                      }`}
                    >
                      {acc.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(acc)}
                          aria-label={`Edit GL ${acc.code}`}
                          className="inline-flex size-9 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
                        >
                          <Edit3 aria-hidden="true" className="size-4" />
                        </button>
                        {!acc.is_system && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(acc)}
                            aria-label={`Delete GL ${acc.code}`}
                            className="inline-flex size-9 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-destructive"
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit GL Account Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="coa-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-4">
              <div>
                <p className="caption-3 text-accent-strong">General Ledger</p>
                <h2 id="coa-modal-title" className="mt-1 heading-6 text-fg">
                  {editing ? `Edit GL Account (${editing.code})` : "Add GL Account"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSave} noValidate className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                {modalError && (
                  <div role="alert" className="mb-4 rounded-lg border border-destructive/40 bg-surface-muted p-3 text-xs text-destructive">
                    {modalError}
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  {!editing && (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="coa-code" className="title-4 text-fg">
                        GL Code <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="coa-code"
                        type="text"
                        required
                        maxLength={20}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="e.g. 6070"
                        className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 font-mono text-base text-fg"
                      />
                      {fieldErrors.code && <span className="caption-5 text-destructive">{fieldErrors.code}</span>}
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="coa-name" className="title-4 text-fg">
                      Account Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="coa-name"
                      type="text"
                      required
                      maxLength={150}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Technician Uniforms & PPE"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                    />
                    {fieldErrors.name && <span className="caption-5 text-destructive">{fieldErrors.name}</span>}
                  </div>

                  <Combobox
                    label="Account Category"
                    allLabel="Select category"
                    options={ACCOUNT_TYPES.map((t) => COA_TYPE_LABELS[t])}
                    value={COA_TYPE_LABELS[accountType]}
                    onChange={(label) => {
                      const next = TYPE_LABEL_TO_KEY[label];
                      if (next) {
                        setAccountType(next);
                        setNormalBalance(next === "asset" || next === "cogs" || next === "expense" ? "debit" : "credit");
                      }
                    }}
                  />

                  <div className="flex flex-col gap-1.5">
                    <span className="title-4 text-fg">Normal Balance</span>
                    <div className="grid grid-cols-2 gap-2">
                      {(["debit", "credit"] as const).map((bal) => (
                        <button
                          key={bal}
                          type="button"
                          onClick={() => setNormalBalance(bal)}
                          className={`min-h-11 rounded-lg border text-sm font-semibold capitalize transition-colors ${
                            normalBalance === bal
                              ? "border-primary bg-primary text-on-primary"
                              : "border-border bg-surface text-fg hover:bg-surface-muted"
                          }`}
                        >
                          {bal}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="coa-subtype" className="title-4 text-fg">
                      Subtype (optional)
                    </label>
                    <input
                      id="coa-subtype"
                      type="text"
                      maxLength={80}
                      value={subtype}
                      onChange={(e) => setSubtype(e.target.value)}
                      placeholder="e.g. Field Operations, Direct Material"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="coa-description" className="title-4 text-fg">
                      Description (optional)
                    </label>
                    <textarea
                      id="coa-description"
                      rows={3}
                      maxLength={500}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe what transactions post to this GL account."
                      className="w-full rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-base text-fg"
                    />
                  </div>

                  {editing && (
                    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-fg">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="size-4 accent-primary"
                      />
                      <span>Account is active</span>
                    </label>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 justify-end gap-3 border-t border-border bg-surface px-6 py-4">
                <button type="button" onClick={() => setModalOpen(false)} className={buttonClasses("secondary", "md")}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  aria-busy={saving}
                  className={buttonClasses("primary", "md", "disabled:opacity-60")}
                >
                  {saving ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : null}
                  <span>{editing ? "Save changes" : "Add GL account"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
