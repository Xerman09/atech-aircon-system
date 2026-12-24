"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import type { BankAccount, BankAccountType } from "@/lib/bank-accounts";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

export interface SaveBankAccountInput {
  bank_name: string;
  account_name: string;
  account_type: BankAccountType;
  account_last4: string;
  notes: string | null;
  is_active: boolean;
}

export interface BankAccountActionResult {
  ok: boolean;
  error: string | null;
  fieldErrors: Record<string, string>;
}

function failure(error: string, fieldErrors: Record<string, string> = {}): BankAccountActionResult {
  return { ok: false, error, fieldErrors };
}

/** The token when the signed-in user may manage bank accounts, otherwise the failure to return. */
async function adminToken(slug: string): Promise<string | BankAccountActionResult> {
  const user = await requireTenantSession(slug, await getRoutingMode());
  if (user.role !== "business_admin" && user.role !== "super_admin") {
    return failure("Only business administrators can manage bank accounts.");
  }
  return (await getSessionToken()) || failure("Session expired. Please sign in again.");
}

function revalidate(slug: string) {
  revalidatePath(`/sites/${slug}/admin/bank-accounts`);
  revalidatePath(`/sites/${slug}/admin/expenses`);
}

export async function saveBankAccountAction(
  slug: string,
  id: number | null,
  input: SaveBankAccountInput,
): Promise<BankAccountActionResult> {
  const token = await adminToken(slug);
  if (typeof token !== "string") return token;

  const res = await apiFetch<BankAccount>(id === null ? "/bank-accounts" : `/bank-accounts/${id}`, {
    method: id === null ? "POST" : "PATCH",
    token,
    body: input,
  });
  if (!res.ok) {
    const fields = res.details?.fields;
    return failure(
      res.errorMessage ?? "Unable to save bank account.",
      typeof fields === "object" && fields !== null ? (fields as Record<string, string>) : {},
    );
  }
  revalidate(slug);
  return { ok: true, error: null, fieldErrors: {} };
}

export async function deleteBankAccountAction(slug: string, id: number): Promise<BankAccountActionResult> {
  const token = await adminToken(slug);
  if (typeof token !== "string") return token;

  const res = await apiFetch<{ id: number; deleted: boolean }>(`/bank-accounts/${id}`, { method: "DELETE", token });
  if (!res.ok) return failure(res.errorMessage ?? "Unable to remove bank account.");
  revalidate(slug);
  return { ok: true, error: null, fieldErrors: {} };
}
