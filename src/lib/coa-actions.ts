"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import type { CoaAccount, CoaAccountType, CoaNormalBalance } from "@/lib/coa";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

export interface SaveCoaInput {
  id?: number;
  code?: string;
  name: string;
  account_type: CoaAccountType;
  normal_balance: CoaNormalBalance;
  subtype: string | null;
  description: string | null;
  is_active?: boolean;
}

export async function saveCoaAccountAction(
  slug: string,
  input: SaveCoaInput,
): Promise<{ ok: boolean; account: CoaAccount | null; error: string | null; fieldErrors: Record<string, string> }> {
  const mode = await getRoutingMode();
  const user = await requireTenantSession(slug, mode);
  if (user.role !== "business_admin") {
    return { ok: false, account: null, error: "Only business administrators can modify GL accounts.", fieldErrors: {} };
  }
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, account: null, error: "Session expired. Please sign in again.", fieldErrors: {} };
  }

  const path = input.id ? `/chart-of-accounts/${input.id}` : "/chart-of-accounts";
  const method = input.id ? "PATCH" : "POST";
  const body = input.id
    ? {
        name: input.name,
        account_type: input.account_type,
        normal_balance: input.normal_balance,
        subtype: input.subtype,
        description: input.description,
        ...(typeof input.is_active === "boolean" ? { is_active: input.is_active } : {}),
      }
    : {
        code: input.code,
        name: input.name,
        account_type: input.account_type,
        normal_balance: input.normal_balance,
        subtype: input.subtype,
        description: input.description,
      };

  const res = await apiFetch<CoaAccount>(path, { method, token, body });
  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return { ok: false, account: null, error: res.errorMessage ?? "Unable to save GL account.", fieldErrors: fields };
  }

  revalidatePath(`/sites/${slug}/admin/chart-of-accounts`);
  return { ok: true, account: res.data, error: null, fieldErrors: {} };
}

export async function deleteCoaAccountAction(
  slug: string,
  accountId: number,
): Promise<{ ok: boolean; error: string | null }> {
  const mode = await getRoutingMode();
  const user = await requireTenantSession(slug, mode);
  if (user.role !== "business_admin") {
    return { ok: false, error: "Only business administrators can delete GL accounts." };
  }
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<{ deleted: number }>(`/chart-of-accounts/${accountId}`, { method: "DELETE", token });
  if (!res.ok) {
    return { ok: false, error: res.errorMessage ?? "Unable to delete GL account." };
  }
  revalidatePath(`/sites/${slug}/admin/chart-of-accounts`);
  return { ok: true, error: null };
}

export async function seedDefaultCoaAction(
  slug: string,
): Promise<{ ok: boolean; inserted: number; error: string | null }> {
  const mode = await getRoutingMode();
  const user = await requireTenantSession(slug, mode);
  if (user.role !== "business_admin") {
    return { ok: false, inserted: 0, error: "Only business administrators can restore default GL accounts." };
  }
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, inserted: 0, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<{ inserted: number }>("/chart-of-accounts/seed-defaults", { method: "POST", token });
  if (!res.ok || !res.data) {
    return { ok: false, inserted: 0, error: res.errorMessage ?? "Unable to restore default GL accounts." };
  }
  revalidatePath(`/sites/${slug}/admin/chart-of-accounts`);
  return { ok: true, inserted: res.data.inserted, error: null };
}
