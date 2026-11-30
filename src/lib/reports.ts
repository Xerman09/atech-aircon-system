import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";

export type ArAgingBracket = "current" | "1_30" | "31_60" | "60_plus";

export interface ArAgingBracketSummary {
  amount: number;
  count: number;
}

export interface ArAgingRow {
  id: number;
  invoice_number: string;
  document_type: string;
  status: string;
  issue_date: string;
  due_date: string | null;
  currency: string;
  customer_id: number;
  customer_name: string;
  customer_code: string | null;
  customer_phone: string | null;
  total_amount: number;
  amount_paid_as_of: number;
  balance_due_as_of: number;
  days_overdue: number;
  bracket: ArAgingBracket;
}

export interface ArAgingReportData {
  as_of: string;
  brackets: {
    current: ArAgingBracketSummary;
    days_1_30: ArAgingBracketSummary;
    days_31_60: ArAgingBracketSummary;
    days_60_plus: ArAgingBracketSummary;
    total_ar: ArAgingBracketSummary;
  };
  items: ArAgingRow[];
}

export const AR_BRACKET_LABELS: Record<ArAgingBracket, string> = {
  current: "Current",
  "1_30": "1–30 Days Overdue",
  "31_60": "31–60 Days Overdue",
  "60_plus": "60+ Days Overdue",
};

export async function fetchArAgingReport(
  token: string,
  filters: { as_of?: string; bracket?: string; q?: string },
): Promise<{ data: ArAgingReportData | null; error: string | null }> {
  const qs = new URLSearchParams();
  if (filters.as_of) qs.set("as_of", filters.as_of);
  if (filters.bracket) qs.set("bracket", filters.bracket);
  if (filters.q) qs.set("q", filters.q);
  const str = qs.toString();

  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }

  try {
    const res = await fetch(`${getServerApiUrl()}/reports/ar-aging${str ? `?${str}` : ""}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: ArAgingReportData;
      error?: { message?: string };
    } | null;

    if (res.ok && json?.success && json.data) {
      return { data: json.data, error: null };
    }
    return { data: null, error: json?.error?.message ?? "Unable to load AR Aging report." };
  } catch {
    return { data: null, error: "Unable to reach the server right now." };
  }
}
