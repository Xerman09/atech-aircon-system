import { apiFetchWithMeta } from "./shared";

export interface AuditLogItem {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  business_id: number | null;
  business_name: string | null;
  business_slug: string | null;
  actor_name: string | null;
  actor_email: string | null;
  ip_address: string | null;
  request_id: string | null;
  created_at: string | null;
}

export interface AuditLogFilters {
  q?: string;
  action?: string;
  page?: number;
}

export interface AuditLogsMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  actions: string[];
}

export async function fetchSuperAdminAuditLogs(
  token: string,
  filters: AuditLogFilters,
): Promise<{
  items: AuditLogItem[];
  meta: AuditLogsMeta;
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.action) qs.set("action", filters.action);
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  qs.set("per_page", "25");

  const path = `/super-admin/audit-logs?${qs.toString()}`;
  const res = await apiFetchWithMeta<AuditLogItem[]>(path, token);
  if (!res.ok) {
    return {
      items: [],
      meta: { page: 1, per_page: 25, total: 0, total_pages: 1, actions: [] },
      error: res.errorMessage ?? "Unable to load audit logs.",
    };
  }

  return {
    items: res.data ?? [],
    meta: {
      page: Number(res.meta?.page ?? 1),
      per_page: Number(res.meta?.per_page ?? 25),
      total: Number(res.meta?.total ?? 0),
      total_pages: Number(res.meta?.total_pages ?? 1),
      actions: Array.isArray(res.meta?.actions) ? res.meta!.actions.map(String) : [],
    },
    error: null,
  };
}

/** Plain-language names for audit actions, so the log never shows internal event keys. */
const AUDIT_ACTION_LABELS: Record<string, string> = {
  "auth.login.success": "Signed in",
  "auth.login.failed": "Failed sign-in attempt",
  "auth.login.blocked": "Sign-in blocked (too many attempts)",
  "auth.logout": "Signed out",
  "auth.logout_all": "Signed out of all devices",
  "business.registered": "Business registered",
  "business.status.updated": "Business status changed",
  "business.subscription.updated": "Subscription changed",
  "business.storefront.updated": "Storefront updated",
  "business.logo.updated": "Logo updated",
  "customer.created": "Customer added",
  "customer.updated": "Customer updated",
  "customer.deleted": "Customer removed",
  "customer_unit.created": "Aircon unit added",
  "customer_unit.updated": "Aircon unit updated",
  "customer_unit.deleted": "Aircon unit removed",
  "service_log.created": "Service visit logged",
  "service_log.updated": "Service visit updated",
  "service_log.deleted": "Service visit removed",
  "inquiry.submitted": "Inquiry received",
  "inquiry.converted": "Inquiry turned into a customer",
  "inquiry.status.updated": "Inquiry status changed",
  "invoice.created": "Invoice created",
  "invoice.status.updated": "Invoice status changed",
  "payment.posted": "Payment recorded",
  "expense.created": "Expense added",
  "expense.updated": "Expense updated",
  "expense.deleted": "Expense removed",
  "expense.receipt.uploaded": "Receipt uploaded",
  "super_admin.plan.updated": "Plan settings changed",
  "super_admin.subscription_invoice.created": "Subscription bill issued",
  "super_admin.subscription_payment.posted": "Subscription payment recorded",
  "super_admin.subscription_reminder.sent": "Payment reminder emailed",
  "super_admin.subscription_reminder.failed": "Payment reminder could not be sent",
  "user.super_admin.created": "Platform administrator added",
};

const AUDIT_ENTITY_LABELS: Record<string, string> = {
  user: "User account",
  business: "Business",
  customer: "Customer",
  customer_unit: "Aircon unit",
  service_log: "Service visit",
  inquiry: "Inquiry",
  invoice: "Invoice",
  payment: "Payment",
  expense: "Expense",
  plan: "Plan",
  subscription_plan: "Plan",
  plan_definition: "Plan",
  subscription_invoice: "Subscription bill",
  subscription_payment: "Subscription payment",
  subscription_reminder: "Payment reminder",
};

function sentenceCase(raw: string): string {
  const words = raw.replace(/[._]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "";
}

export function describeAuditAction(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? sentenceCase(action.replace(/^super_admin\./, ""));
}

/** What the event was about ("Customer", "Subscription bill"), or null for general events. */
export function describeAuditEntity(entityType: string | null): string | null {
  if (!entityType || entityType === "event") return null;
  return AUDIT_ENTITY_LABELS[entityType] ?? sentenceCase(entityType);
}
