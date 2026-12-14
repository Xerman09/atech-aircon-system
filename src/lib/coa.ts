import { apiFetch } from "@/lib/api";

export type CoaAccountType = "asset" | "liability" | "equity" | "revenue" | "cogs" | "expense";
export type CoaNormalBalance = "debit" | "credit";

export interface CoaAccount {
  id: number;
  business_id: number;
  code: string;
  name: string;
  account_type: CoaAccountType;
  normal_balance: CoaNormalBalance;
  subtype: string | null;
  description: string | null;
  is_system: boolean;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface CoaSummary {
  total: number;
  by_type: Record<CoaAccountType, number>;
}

export interface CoaPayload {
  accounts: CoaAccount[];
  summary: CoaSummary;
}

export const COA_TYPE_LABELS: Record<CoaAccountType, string> = {
  asset: "Asset",
  liability: "Liability",
  equity: "Equity",
  revenue: "Revenue",
  cogs: "COGS & Direct Cost",
  expense: "Operating Expense",
};

export async function fetchChartOfAccounts(
  token: string,
  filters: { q?: string; type?: string } = {},
): Promise<{ data: CoaPayload | null; error: string | null }> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.type) qs.set("type", filters.type);
  const query = qs.toString();
  const res = await apiFetch<CoaPayload>(`/chart-of-accounts${query ? `?${query}` : ""}`, { token });
  if (!res.ok || !res.data) {
    return { data: null, error: res.errorMessage ?? "Unable to load Chart of Accounts." };
  }
  return { data: res.data, error: null };
}
