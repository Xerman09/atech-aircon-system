import { apiFetch } from "@/lib/api";
import type { TenantCustomer } from "@/lib/crm";

export type UnitTypeCode =
  | "window"
  | "split"
  | "floor_mounted"
  | "cassette"
  | "ducted"
  | "portable"
  | "other";

export type UnitStatus = "active" | "inactive" | "removed";

export interface CustomerUnit {
  id: number;
  business_id: number;
  customer_id: number;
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
  created_at: string | null;
  service_count: number;
  last_service_date: string | null;
  next_pms_date: string | null;
}

export interface UnitFilters {
  q?: string;
  unit_type?: string;
  status?: string;
}

export const UNIT_TYPE_LABELS: Record<UnitTypeCode, string> = {
  split: "Split Type",
  window: "Window Type",
  floor_mounted: "Floor Mounted",
  cassette: "Cassette",
  ducted: "Ducted",
  portable: "Portable",
  other: "Other",
};

export async function fetchCustomerDetail(
  token: string,
  customerId: number,
): Promise<{
  customer: TenantCustomer | null;
  notFound: boolean;
  error: string | null;
}> {
  const res = await apiFetch<TenantCustomer>(`/customers/${customerId}`, { token });
  if (res.ok && res.data) {
    return { customer: res.data, notFound: false, error: null };
  }
  if (res.status === 404) {
    return { customer: null, notFound: true, error: null };
  }
  return {
    customer: null,
    notFound: false,
    error: res.errorMessage ?? "Unable to load customer profile.",
  };
}

export async function fetchCustomerUnits(
  token: string,
  customerId: number,
  filters: UnitFilters = {},
): Promise<{
  units: CustomerUnit[];
  error: string | null;
}> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.unit_type) qs.set("unit_type", filters.unit_type);
  if (filters.status) qs.set("status", filters.status);
  const str = qs.toString();

  const res = await apiFetch<CustomerUnit[]>(
    `/customers/${customerId}/units${str ? `?${str}` : ""}`,
    { token },
  );
  if (res.ok && res.data) {
    return { units: res.data, error: null };
  }
  return {
    units: [],
    error: res.errorMessage ?? "Unable to load AC units for this customer.",
  };
}
