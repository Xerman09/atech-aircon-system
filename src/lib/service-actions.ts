"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import {
  fetchTenantServiceLogs,
  type ServiceLog,
  type ServiceLogStatus,
  type ServiceLogType,
} from "@/lib/services";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

export async function loadCustomerServiceLogsAction(
  slug: string,
  customerId: number,
): Promise<{ ok: boolean; logs: ServiceLog[]; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, logs: [], error: "Session expired. Please sign in again." };
  }

  const res = await fetchTenantServiceLogs(token, { customer_id: customerId, per_page: 50 });
  if (res.error) {
    return { ok: false, logs: [], error: res.error };
  }
  return { ok: true, logs: res.items, error: null };
}

export interface CreateServiceLogInput {
  customerId: number;
  unitId: number;
  service_date: string;
  service_type: ServiceLogType;
  status: ServiceLogStatus;
  technician_name: string | null;
  parts_used: string | null;
  freon_type: string | null;
  freon_used_kg: number | null;
  remarks: string | null;
  next_pms_due_date: string | null;
}

export async function createUnitServiceLogAction(
  slug: string,
  input: CreateServiceLogInput,
): Promise<{
  ok: boolean;
  log: ServiceLog | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, log: null, error: "Session expired. Please sign in again.", fieldErrors: {} };
  }

  const res = await apiFetch<ServiceLog>(`/units/${input.unitId}/service-logs`, {
    method: "POST",
    token,
    body: {
      service_date: input.service_date,
      service_type: input.service_type,
      status: input.status,
      technician_name: input.technician_name,
      parts_used: input.parts_used,
      freon_type: input.freon_type,
      freon_used_kg: input.freon_used_kg,
      remarks: input.remarks,
      next_pms_due_date: input.next_pms_due_date,
    },
  });

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      log: null,
      error: res.errorMessage ?? "Unable to log service entry.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}/admin/customers/${input.customerId}`);
  revalidatePath(`/sites/${slug}/admin/services`);
  return { ok: true, log: res.data, error: null, fieldErrors: {} };
}

export async function fetchUnitServiceLogsAction(
  slug: string,
  unitId: number,
): Promise<{ ok: boolean; logs: ServiceLog[]; error: string | null }> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, logs: [], error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch<ServiceLog[]>(`/units/${unitId}/service-logs`, { token });
  if (!res.ok || !res.data) {
    return { ok: false, logs: [], error: res.errorMessage ?? "Unable to load unit service history." };
  }
  return { ok: true, logs: res.data, error: null };
}
