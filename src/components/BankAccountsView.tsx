"use client";

import { AlertCircle, CheckCircle2, Landmark, Loader2, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { deleteBankAccountAction, saveBankAccountAction } from "@/lib/bank-account-actions";
import { BANK_ACCOUNT_TYPE_LABELS, type BankAccount, type BankAccountType, bankAccountName } from "@/lib/bank-accounts";

const ACCOUNT_TYPES = Object.keys(BANK_ACCOUNT_TYPE_LABELS) as BankAccountType[];
const INPUT_CLASSES = "min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 body-3 text-fg";
const DESTRUCTIVE_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-destructive px-3 py-2 button-sm text-destructive hover:bg-surface-muted disabled:opacity-60";

export interface BankAccountsViewProps {
  slug: string;
  canManage: boolean;
  accounts: BankAccount[];
  error: string | null;
}

type OpenDialog = { kind: "form"; account: BankAccount | null } | { kind: "remove"; account: BankAccount };

export function BankAccountsView({ slug, canManage, accounts, error }: BankAccountsViewProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function open(next: OpenDialog) {
    setMessage(null);
    setDialog(next);
  }

  function finish(done: string) {
    setDialog(null);
    setMessage(done);
    router.refresh();
  }

  const addButton = (
    <button
      type="button"
      onClick={() => open({ kind: "form", account: null })}
      className={buttonClasses("primary", "sm", "self-start")}
    >
      <Plus aria-hidden="true" className="size-4" />
      Add bank account
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div role="status">
        {message && (
          <p className="flex items-center gap-2 rounded-xl border border-border bg-surface p-4 body-6 text-success">
            <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
            {message}
          </p>
        )}
      </div>

      {error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface p-8 text-center">
          <AlertCircle aria-hidden="true" className="size-8 text-destructive" />
          <p className="title-3 text-fg">Unable to load bank accounts</p>
          <p className="body-6 text-fg-muted">{error}</p>
          <button type="button" onClick={() => router.refresh()} className={buttonClasses("primary", "sm")}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Retry
          </button>
        </div>
      ) : accounts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface p-10 text-center">
          <Landmark aria-hidden="true" className="size-8 text-accent-strong" />
          <p className="title-3 text-fg">No bank accounts yet</p>
          <p className="max-w-md body-6 text-fg-muted">
            {canManage
              ? "Add the accounts your business pays from, then choose one when you record an expense."
              : "Ask your business administrator to add the accounts your business pays from."}
          </p>
          {canManage && <div>{addButton}</div>}
        </div>
      ) : (
        <>
          {canManage && addButton}
          <ul aria-label="Bank accounts" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account) => {
              const name = bankAccountName(account.bank_name, account.account_last4);
              return (
                <li key={account.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="min-w-0 title-3 text-fg [overflow-wrap:anywhere]">{account.bank_name}</h2>
                    <span
                      className={`shrink-0 rounded-full border border-border bg-surface-muted px-2.5 py-0.5 caption-5 ${account.is_active ? "text-success" : "text-fg-muted"}`}
                    >
                      {account.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 body-6 text-fg-muted [overflow-wrap:anywhere]">
                    <p className="text-fg">{account.account_name}</p>
                    <p>
                      {BANK_ACCOUNT_TYPE_LABELS[account.account_type]} ending{" "}
                      <span className="tabular-nums">{account.account_last4}</span>
                    </p>
                    {account.notes && <p>{account.notes}</p>}
                  </div>
                  {canManage && (
                    <div className="mt-auto flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        aria-label={`Edit ${name}`}
                        onClick={() => open({ kind: "form", account })}
                        className={buttonClasses("secondary", "sm")}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${name}`}
                        onClick={() => open({ kind: "remove", account })}
                        className={DESTRUCTIVE_BUTTON}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {dialog?.kind === "form" && (
        <BankAccountForm slug={slug} account={dialog.account} onClose={() => setDialog(null)} onSaved={finish} />
      )}
      {dialog?.kind === "remove" && (
        <RemoveDialog slug={slug} account={dialog.account} onClose={() => setDialog(null)} onRemoved={finish} />
      )}
    </div>
  );
}

/** Native modal dialog: the browser traps focus, handles Escape, and returns focus on close. */
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-fg backdrop:bg-[var(--overlay)]"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={titleId} className="title-2 text-fg">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function ErrorText({ id, children }: { id?: string; children?: string | null }) {
  return children ? (
    <p id={id} role="alert" className="mt-1.5 body-6 text-destructive">
      {children}
    </p>
  ) : null;
}

function BankAccountForm({
  slug,
  account,
  onClose,
  onSaved,
}: {
  slug: string;
  account: BankAccount | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const id = useId();
  const [bankName, setBankName] = useState(account?.bank_name ?? "");
  const [accountName, setAccountName] = useState(account?.account_name ?? "");
  const [accountType, setAccountType] = useState<BankAccountType>(account?.account_type ?? "savings");
  const [last4, setLast4] = useState(account?.account_last4 ?? "");
  const [notes, setNotes] = useState(account?.notes ?? "");
  const [isActive, setIsActive] = useState(account?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSaving(true);
    const bank = bankName.trim();
    const res = await saveBankAccountAction(slug, account?.id ?? null, {
      bank_name: bank,
      account_name: accountName.trim(),
      account_type: accountType,
      account_last4: last4,
      notes: notes.trim() || null,
      is_active: isActive,
    }).catch(() => ({ ok: false, error: "Unable to reach the server right now.", fieldErrors: {} }));
    setSaving(false);
    if (!res.ok) {
      setFieldErrors(res.fieldErrors);
      setError(res.error);
      return;
    }
    onSaved(`${account ? "Updated" : "Added"} ${bankAccountName(bank, last4)}.`);
  }

  function errorProps(field: string) {
    return { "aria-invalid": Boolean(fieldErrors[field]), "aria-describedby": `${id}-${field}-help ${id}-${field}-error` };
  }

  return (
    <Modal title={account ? "Edit bank account" : "Add bank account"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor={`${id}-bank`} className="mb-1.5 block title-4 text-fg">
            Bank or e-wallet <span className="text-destructive">*</span>
          </label>
          <input
            id={`${id}-bank`}
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder="e.g., BDO, BPI, GCash"
            className={INPUT_CLASSES}
            {...errorProps("bank_name")}
          />
          <ErrorText id={`${id}-bank_name-error`}>{fieldErrors.bank_name}</ErrorText>
        </div>

        <div>
          <label htmlFor={`${id}-name`} className="mb-1.5 block title-4 text-fg">
            Account name <span className="text-destructive">*</span>
          </label>
          <input
            id={`${id}-name`}
            type="text"
            required
            minLength={2}
            maxLength={150}
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            placeholder="Name on the account"
            className={INPUT_CLASSES}
            {...errorProps("account_name")}
          />
          <ErrorText id={`${id}-account_name-error`}>{fieldErrors.account_name}</ErrorText>
        </div>

        <div>
          <Combobox
            label="Account type"
            allLabel={BANK_ACCOUNT_TYPE_LABELS.savings}
            options={ACCOUNT_TYPES.filter((t) => t !== "savings")}
            optionLabels={BANK_ACCOUNT_TYPE_LABELS}
            value={accountType === "savings" ? "" : accountType}
            onChange={(v) => setAccountType((v || "savings") as BankAccountType)}
            placeholder="Search account types"
          />
          <ErrorText>{fieldErrors.account_type}</ErrorText>
        </div>

        <div>
          <label htmlFor={`${id}-last4`} className="mb-1.5 block title-4 text-fg">
            Last 4 digits of the account number <span className="text-destructive">*</span>
          </label>
          <input
            id={`${id}-last4`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            pattern="[0-9]{4}"
            maxLength={4}
            title="Enter exactly 4 digits"
            value={last4}
            onChange={(e) => setLast4(e.target.value)}
            placeholder="0123"
            className={`${INPUT_CLASSES} tabular-nums`}
            {...errorProps("account_last4")}
          />
          <p id={`${id}-account_last4-help`} className="mt-1.5 body-6 text-fg-muted">
            For your safety, the full account number is not stored.
          </p>
          <ErrorText id={`${id}-account_last4-error`}>{fieldErrors.account_last4}</ErrorText>
        </div>

        <div>
          <label htmlFor={`${id}-notes`} className="mb-1.5 block title-4 text-fg">
            Notes (optional)
          </label>
          <input
            id={`${id}-notes`}
            type="text"
            maxLength={255}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Used for supplier payments"
            className={INPUT_CLASSES}
            {...errorProps("notes")}
          />
          <ErrorText id={`${id}-notes-error`}>{fieldErrors.notes}</ErrorText>
        </div>

        {account && (
          <label className="flex min-h-11 items-center gap-3 body-6 text-fg">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="size-5 shrink-0 accent-[var(--accent-strong)]"
            />
            Active (can be chosen for new expenses)
          </label>
        )}

        <ErrorText>{error}</ErrorText>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button type="button" onClick={onClose} className={buttonClasses("secondary", "sm")}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={buttonClasses("primary", "sm", "disabled:opacity-60")}>
            {saving && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            {account ? "Save changes" : "Save account"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function RemoveDialog({
  slug,
  account,
  onClose,
  onRemoved,
}: {
  slug: string;
  account: BankAccount;
  onClose: () => void;
  onRemoved: (message: string) => void;
}) {
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = bankAccountName(account.bank_name, account.account_last4);

  async function remove() {
    setError(null);
    setRemoving(true);
    const res = await deleteBankAccountAction(slug, account.id).catch(() => ({
      ok: false,
      error: "Unable to reach the server right now.",
    }));
    setRemoving(false);
    if (res.ok) onRemoved(`Removed ${name}.`);
    else setError(res.error);
  }

  return (
    <Modal title="Remove bank account?" onClose={onClose}>
      <p className="body-6 text-fg-muted [overflow-wrap:anywhere]">
        {name} will no longer be available for new expenses. Expenses already paid from it will keep showing it.
      </p>
      <ErrorText>{error}</ErrorText>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className={buttonClasses("secondary", "sm")}>
          Cancel
        </button>
        <button type="button" onClick={remove} disabled={removing} className={DESTRUCTIVE_BUTTON}>
          {removing && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          Remove account
        </button>
      </div>
    </Modal>
  );
}
