"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import type {
  BusinessStatus,
  PlanDefinition,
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

export interface PlanMutationResult {
  ok: boolean;
  plan: PlanDefinition | null;
  error: string | null;
}

export async function updatePlanDefinitionAction(input: {
  planKey: SubscriptionPlan;
  name?: string;
  tagline?: string;
  monthly_price_php?: number | null;
  max_users?: number | null;
  allow_custom_branding?: boolean;
  allow_subdomain?: boolean;
  modules?: Record<string, boolean>;
}): Promise<PlanMutationResult> {
  await requireSuperAdminSession();
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, plan: null, error: "Session expired. Please sign in again." };
  }

  const body: Record<string, unknown> = {};
  if (input.name !== undefined) body.name = input.name;
  if (input.tagline !== undefined) body.tagline = input.tagline;
  if (input.monthly_price_php !== undefined) body.monthly_price_php = input.monthly_price_php;
  if (input.max_users !== undefined) body.max_users = input.max_users;
  if (input.allow_custom_branding !== undefined) body.allow_custom_branding = input.allow_custom_branding;
  if (input.allow_subdomain !== undefined) body.allow_subdomain = input.allow_subdomain;
  if (input.modules !== undefined) body.modules = input.modules;

  const res = await apiFetch<PlanDefinition>(`/super-admin/plans/${input.planKey}`, {
    method: "PATCH",
    token,
    body,
  });

  if (!res.ok || !res.data) {
    return { ok: false, plan: null, error: res.errorMessage ?? "Failed to update plan definition." };
  }

  revalidatePath("/super-admin/plans");
  revalidatePath("/super-admin/subscriptions");
  revalidatePath("/super-admin");
  return { ok: true, plan: res.data, error: null };
}
