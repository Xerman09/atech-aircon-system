import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";

export interface DashboardKpis {
  today_jobs_count: number;
  pending_inquiries_count: number;
  due_pms_count: number;
  total_customers: number;
  total_units: number;
  month_sales_billed: number;
  month_collections: number;
  month_expenses: number;
  outstanding_ar_balance: number;
}

export interface DashboardTodayJob {
  id: number;
  customer_id: number;
  customer_unit_id: number;
  service_date: string;
  scheduled_time: string | null;
  service_type: string;
  status: string;
  technician_name: string | null;
  customer_name: string;
  customer_code: string | null;
  customer_phone: string | null;
  customer_city: string | null;
  unit_brand: string;
  unit_model: string | null;
  unit_room_location: string | null;
}

export interface DashboardPendingInquiry {
  id: number;
  full_name: string;
  phone: string;
  city: string | null;
  barangay: string | null;
  service_type: string;
  preferred_date: string | null;
  status: string;
  created_at: string | null;
}

export interface DashboardDuePms {
  id: number;
  customer_id: number;
  customer_unit_id: number;
  service_date: string;
  next_pms_due_date: string;
  pms_due_state: "overdue" | "due_soon";
  service_type: string;
  technician_name: string | null;
  customer_name: string;
  customer_phone: string | null;
  unit_brand: string;
  unit_model: string | null;
  unit_room_location: string | null;
}

export interface DashboardCustomerPin {
  id: number;
  customer_code: string | null;
  full_name: string;
  phone: string | null;
  city: string | null;
  barangay: string | null;
  latitude: number;
  longitude: number;
  unit_count: number;
}

export interface TenantDashboardData {
  as_of_date: string;
  kpis: DashboardKpis;
  today_jobs: DashboardTodayJob[];
  pending_inquiries: DashboardPendingInquiry[];
  due_pms: DashboardDuePms[];
  geotagged_customers: DashboardCustomerPin[];
}

export async function fetchTenantDashboard(token: string): Promise<{
  data: TenantDashboardData | null;
  error: string | null;
}> {
  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }

  try {
    const res = await fetch(`${getServerApiUrl()}/dashboard`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: TenantDashboardData;
      error?: { message?: string };
    } | null;

    if (res.ok && json?.success && json.data) {
      return { data: json.data, error: null };
    }
    return { data: null, error: json?.error?.message ?? "Unable to load dashboard metrics." };
  } catch {
    return { data: null, error: "Unable to reach the server right now." };
  }
}
