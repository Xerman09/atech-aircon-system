"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import type {
  BusinessStatus,
  SubscriptionPlan,
  SubscriptionStatus,
  SuperAdminBusiness,
} from "@/lib/super-admin";

export interface MutationResult {
  ok: boolean;
  business: SuperAdminBusiness | null;
  error: string | null;
}

export async function updateBusinessStatusAction(input: {
  businessId: number;
  status: BusinessStatus;
  reason?: string;
}): Promise<MutationResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, business: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<SuperAdminBusiness>(
    `/super-admin/businesses/${input.businessId}/status`,
    {
      method: "PATCH",
      token,
      body: {
        status: input.status,
        reason: input.reason?.trim() || null,
      },
    },
  );

  if (!res.ok || !res.data) {
    return { ok: false, business: null, error: res.errorMessage ?? "Failed to update business status." };
  }

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/businesses");
  revalidatePath("/super-admin/subscriptions");
  revalidatePath("/super-admin/plans");
  return { ok: true, business: res.data, error: null };
}

export async function updateBusinessSubscriptionAction(input: {
  businessId: number;
  subscription_plan: SubscriptionPlan;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: string | null;
}): Promise<MutationResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, business: null, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<SuperAdminBusiness>(
    `/super-admin/businesses/${input.businessId}/subscription`,
    {
      method: "PATCH",
      token,
      body: {
        subscription_plan: input.subscription_plan,
        subscription_status: input.subscription_status,
        subscription_expires_at: input.subscription_expires_at || null,
      },
    },
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      business: null,
      error: res.errorMessage ?? "Failed to update subscription.",
    };
  }

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/businesses");
  revalidatePath("/super-admin/subscriptions");
  revalidatePath("/super-admin/plans");
  return { ok: true, business: res.data, error: null };
}
