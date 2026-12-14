import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import type { PaginationMeta } from "@/lib/crm";

export type ServiceLogType =
  | "installation"
  | "cleaning"
  | "repair"
  | "pms"
  | "freon_charging"
  | "inspection"
  | "dismantling"
  | "other";

export type ServiceLogStatus = "scheduled" | "in_progress" | "completed" | "cancelled";
export type PmsDueState = "overdue" | "due_soon" | "upcoming" | null;
export type PmsDueFilter = "due_30d" | "overdue" | "upcoming";

export interface ServiceLog {
  id: number;
  business_id: number;
  customer_id: number;
  customer_unit_id: number;
  invoice_id: number | null;
  service_date: string;
  scheduled_time: string | null;
  status: ServiceLogStatus;
  service_type: ServiceLogType;
  technician_user_id: number | null;
  technician_name: string | null;
  parts_used: string | null;
  freon_type: string | null;
  freon_used_kg: number | null;
  remarks: string | null;
  next_pms_due_date: string | null;
  pms_due_state: PmsDueState;
  completed_at: string | null;
  created_at: string | null;
  customer_name: string | null;
  customer_code: string | null;
  customer_phone: string | null;
  unit_brand: string | null;
  unit_model: string | null;
  unit_type: string | null;
  unit_room_location: string | null;
  unit_serial_number: string | null;
}

export interface ServiceLogFilters {
  q?: string;
  customer_id?: number;
  service_type?: string;
  status?: string;
  pms_due?: string;
  page?: number;
  per_page?: number;
}

export const SERVICE_TYPE_LABELS: Record<ServiceLogType, string> = {
  cleaning: "General Cleaning",
  pms: "Preventive Maintenance (PMS)",
  installation: "Installation",
  repair: "Repair / Troubleshooting",
  freon_charging: "Freon Charging",
  inspection: "Inspection / Checkup",
  dismantling: "Dismantling / Pullout",
  other: "Other Service",
};

export async function fetchTenantServiceLogs(
  token: string,
  filters: ServiceLogFilters,
): Promise<{
  items: ServiceLog[];
  meta: PaginationMeta;
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.customer_id) qs.set("customer_id", String(filters.customer_id));
  if (filters.service_type) qs.set("service_type", filters.service_type);
  if (filters.status) qs.set("status", filters.status);
  if (filters.pms_due) qs.set("pms_due", filters.pms_due);
  if (filters.page && filters.page > 1) qs.set("page", String(filters.page));
  qs.set("per_page", String(filters.per_page ?? 20));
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
    const res = await fetch(`${getServerApiUrl()}/service-logs${str ? `?${str}` : ""}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: ServiceLog[];
      meta?: Record<string, unknown>;
      error?: { message?: string };
    } | null;

    if (res.ok && json?.success) {
      return {
        items: json.data ?? [],
        meta: {
          page: Number(json.meta?.page ?? 1),
          per_page: Number(json.meta?.per_page ?? 20),
          total: Number(json.meta?.total ?? 0),
          total_pages: Number(json.meta?.total_pages ?? 1),
        },
        error: null,
      };
    }
    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      error: json?.error?.message ?? "Unable to load service history.",
    };
  } catch {
    return {
      items: [],
      meta: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      error: "Unable to reach the server right now.",
    };
  }
}
