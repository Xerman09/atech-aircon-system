"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";
import { fetchCustomerUnits, type CustomerUnit, type UnitStatus, type UnitTypeCode } from "@/lib/units";

export async function loadCustomerUnitsAction(
  slug: string,
  customerId: number,
): Promise<{
  ok: boolean;
  units: CustomerUnit[];
  error: string | null;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, units: [], error: "Session expired. Please sign in again." };
  }

  const res = await fetchCustomerUnits(token, customerId);
  if (res.error) {
    return { ok: false, units: [], error: res.error };
  }
  return { ok: true, units: res.units, error: null };
}

export interface SaveCustomerUnitInput {
  id?: number;
  customerId: number;
  brand: string;
  model: string | null;
  unit_type: UnitTypeCode;
  horsepower: number | null;
  is_inverter: boolean;
  serial_number: string | null;
  room_location: string | null;
  install_date: string | null;
  warranty_until: string | null;
  status: UnitStatus;
  notes: string | null;
}

export async function saveCustomerUnitAction(
  slug: string,
  input: SaveCustomerUnitInput,
): Promise<{
  ok: boolean;
  unit: CustomerUnit | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  const mode = await getRoutingMode();
  await requireTenantSession(slug, mode);
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, unit: null, error: "Session expired. Please sign in again.", fieldErrors: {} };
  }

  const path = input.id ? `/units/${input.id}` : `/customers/${input.customerId}/units`;
  const method = input.id ? "PATCH" : "POST";

  const res = await apiFetch<CustomerUnit>(path, {
    method,
    token,
    body: {
      brand: input.brand,
      model: input.model,
      unit_type: input.unit_type,
      horsepower: input.horsepower,
      is_inverter: input.is_inverter,
      serial_number: input.serial_number,
      room_location: input.room_location,
      install_date: input.install_date,
      warranty_until: input.warranty_until,
      status: input.status,
      notes: input.notes,
    },
  });

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      unit: null,
      error: res.errorMessage ?? "Unable to save AC unit.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}/admin/customers`);
  revalidatePath(`/sites/${slug}/admin/customers/${input.customerId}`);
  return { ok: true, unit: res.data, error: null, fieldErrors: {} };
}

export async function deleteCustomerUnitAction(
  slug: string,
  customerId: number,
  unitId: number,
): Promise<{ ok: boolean; error: string | null }> {
  const mode = await getRoutingMode();
  const user = await requireTenantSession(slug, mode);
  if (user.role !== "business_admin") {
    return { ok: false, error: "Only business administrators can remove AC units." };
  }

  const token = await getSessionToken();
  if (!token) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  const res = await apiFetch(`/units/${unitId}`, { method: "DELETE", token });
  if (!res.ok) {
    return { ok: false, error: res.errorMessage ?? "Unable to remove AC unit." };
  }

  revalidatePath(`/sites/${slug}/admin/customers`);
  revalidatePath(`/sites/${slug}/admin/customers/${customerId}`);
  return { ok: true, error: null };
}
