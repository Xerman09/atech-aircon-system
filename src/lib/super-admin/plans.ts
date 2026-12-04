import { apiFetch } from "@/lib/api";
import type { SubscriptionPlan } from "./shared";

export interface PlanModuleDefinition {
  key: string;
  label: string;
  category: string;
  phase: string;
  description: string;
}

export interface PlanDefinition {
  plan_key: SubscriptionPlan;
  name: string;
  tagline: string;
  monthly_price_php: number | null;
  max_users: number | null;
  allow_custom_branding: boolean;
  allow_subdomain: boolean;
  modules: Record<string, boolean>;
  enabled_modules: string[];
  business_count: number;
  sort_order: number;
  updated_at: string | null;
}

export interface SuperAdminPlansData {
  plans: PlanDefinition[];
  module_catalog: PlanModuleDefinition[];
}

export async function fetchSuperAdminPlans(token: string): Promise<{
  data: SuperAdminPlansData | null;
  error: string | null;
}> {
  const res = await apiFetch<SuperAdminPlansData>("/super-admin/plans", { token });
  if (!res.ok || !res.data) {
    return { data: null, error: res.errorMessage ?? "Unable to load subscription plan definitions." };
  }
  return { data: res.data, error: null };
}
