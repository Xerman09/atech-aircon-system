import { apiFetch } from "@/lib/api";

export interface SystemHealthData {
  status: string;
  api_version: string;
  php_version: string;
  app_env: string;
  timezone: string;
  server_time: string | null;
  checks: {
    database: boolean;
    storage_writable: boolean;
  };
  counts: {
    audit_logs: number;
    active_sessions: number;
    inquiries: number;
    invoices: number;
  };
}

export async function fetchSuperAdminSystemHealth(token: string): Promise<{
  data: SystemHealthData | null;
  error: string | null;
}> {
  const res = await apiFetch<SystemHealthData>("/super-admin/system-health", { token });
  if (!res.ok || !res.data) {
    return { data: null, error: res.errorMessage ?? "Unable to load system health telemetry." };
  }
  return { data: res.data, error: null };
}
