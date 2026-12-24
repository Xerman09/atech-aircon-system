"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import type { ExpenseCategory, ExpensePaymentMethod, TenantExpense } from "@/lib/expenses";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

export interface SaveExpenseInput {
  expense_date: string;
  category: ExpenseCategory;
  coa_account_id: number | null;
  subcategory: string | null;
  description: string;
  supplier_name: string | null;
  amount: number;
  payment_method: ExpensePaymentMethod | null;
  bank_account_id: number | null;
  reference_number: string | null;
}

export async function createExpenseAction(
  slug: string,
  input: SaveExpenseInput,
): Promise<{
  ok: boolean;
  expense: TenantExpense | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, expense: null, error: "Session expired. Please sign in again.", fieldErrors: {} };
  }

  const res = await apiFetch<TenantExpense>("/expenses", {
    method: "POST",
    token,
    body: input,
  });

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      expense: null,
      error: res.errorMessage ?? "Unable to save expense.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}/admin/expenses`);
  return { ok: true, expense: res.data, error: null, fieldErrors: {} };
}

export async function updateExpenseAction(
  slug: string,
  expenseId: number,
  input: SaveExpenseInput,
): Promise<{
  ok: boolean;
  expense: TenantExpense | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, expense: null, error: "Session expired. Please sign in again.", fieldErrors: {} };
  }

  const res = await apiFetch<TenantExpense>(`/expenses/${expenseId}`, {
    method: "PATCH",
    token,
    body: input,
  });

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      expense: null,
      error: res.errorMessage ?? "Unable to update expense.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}/admin/expenses`);
  return { ok: true, expense: res.data, error: null, fieldErrors: {} };
}

export async function deleteExpenseAction(
  slug: string,
  expenseId: number,
): Promise<{ ok: boolean; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<{ id: number; deleted: boolean }>(`/expenses/${expenseId}`, {
    method: "DELETE",
    token,
  });

  if (!res.ok) {
    return { ok: false, error: res.errorMessage ?? "Unable to delete expense." };
  }

  revalidatePath(`/sites/${slug}/admin/expenses`);
  return { ok: true, error: null };
}

export async function uploadExpenseReceiptAction(
  slug: string,
  expenseId: number,
  formData: FormData,
): Promise<{ ok: boolean; expense: TenantExpense | null; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, expense: null, error: "Session expired. Please sign in again." };
  }

  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }

  try {
    const res = await fetch(`${getServerApiUrl()}/expenses/${expenseId}/receipt`, {
      method: "POST",
      headers: reqHeaders,
      body: formData,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: TenantExpense;
      error?: { message?: string; details?: { fields?: Record<string, string> } };
    } | null;

    if (res.ok && json?.success && json.data) {
      revalidatePath(`/sites/${slug}/admin/expenses`);
      return { ok: true, expense: json.data, error: null };
    }
    const fieldMsg = json?.error?.details?.fields?.receipt;
    return {
      ok: false,
      expense: null,
      error: fieldMsg ?? json?.error?.message ?? "Unable to upload receipt image.",
    };
  } catch {
    return { ok: false, expense: null, error: "Unable to reach the server right now." };
  }
}
