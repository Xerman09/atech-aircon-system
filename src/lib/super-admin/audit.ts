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
