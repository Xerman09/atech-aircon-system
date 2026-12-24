import { apiFetch } from "@/lib/api";

export type BankAccountType = "savings" | "checking" | "credit_card" | "e_wallet";

export interface BankAccount {
  id: number;
  business_id: number;
  bank_name: string;
  account_name: string;
  account_type: BankAccountType;
  account_last4: string;
  notes: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export const BANK_ACCOUNT_TYPE_LABELS: Record<BankAccountType, string> = {
  savings: "Savings",
  checking: "Checking",
  credit_card: "Credit card",
  e_wallet: "E-wallet",
};

/** "BDO ending 0123", the short name used wherever an account is mentioned. */
export function bankAccountName(bankName: string, last4: string): string {
  return `${bankName} ending ${last4}`;
}

/** `data` is null when the accounts could not be loaded, so callers can tell that apart from "none yet". */
export async function fetchBankAccounts(
  token: string,
): Promise<{ data: BankAccount[] | null; error: string | null }> {
  const res = await apiFetch<BankAccount[]>("/bank-accounts", { token });
  if (!res.ok || !res.data) {
    return { data: null, error: res.errorMessage ?? "Unable to load bank accounts." };
  }
  return { data: res.data, error: null };
}
