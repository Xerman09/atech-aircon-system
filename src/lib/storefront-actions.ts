"use server";

import { revalidatePath } from "next/cache";
import {
  apiFetch,
  type AcCatalogItem,
  type CoverageArea,
  type ServiceRateItem,
  type TenantBusiness,
} from "@/lib/api";
import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";
import type { StorefrontBlock } from "@/lib/storefront-blocks";

export interface StorefrontUpdatePayload {
  name: string;
  phone: string | null;
  email: string | null;
  address_line: string | null;
  barangay: string | null;
  city: string | null;
  province: string | null;
  postal_code: string | null;
  primary_color: string | null;
  accent_color: string | null;
  timezone: string;
  currency: string;
  tagline: string | null;
  about: string | null;
  business_hours: string | null;
  coverage_areas: CoverageArea[];
  service_rates: ServiceRateItem[];
  ac_catalog: AcCatalogItem[];
  storefront_layout?: StorefrontBlock[] | null;
  storefront_custom_css?: string | null;
}

export async function updateStorefrontAction(
  slug: string,
  payload: StorefrontUpdatePayload,
): Promise<{
  ok: boolean;
  business: TenantBusiness | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  const mode = await getRoutingMode();
  const user = await requireTenantSession(slug, mode);
  if (user.role !== "business_admin") {
    return {
      ok: false,
      business: null,
      error: "Only business administrators can update storefront settings.",
      fieldErrors: {},
    };
  }

  const token = await getSessionToken();
  if (!token) {
    return { ok: false, business: null, error: "Session expired. Please sign in again.", fieldErrors: {} };
  }

  const res = await apiFetch<TenantBusiness>("/business/storefront", {
    method: "PATCH",
    token,
    body: payload,
  });

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      business: null,
      error: res.errorMessage ?? "Unable to save storefront settings.",
      fieldErrors: fields,
    };
  }

  revalidatePath(`/sites/${slug}`);
  revalidatePath(`/sites/${slug}/admin`);
  revalidatePath(`/sites/${slug}/admin/settings`);
  return { ok: true, business: res.data, error: null, fieldErrors: {} };
}

export async function uploadLogoAction(
  slug: string,
  formData: FormData,
): Promise<{ ok: boolean; logoPath: string | null; error: string | null }> {
  const mode = await getRoutingMode();
  const user = await requireTenantSession(slug, mode);
  if (user.role !== "business_admin") {
    return { ok: false, logoPath: null, error: "Only business administrators can upload a logo." };
  }

  const token = await getSessionToken();
  if (!token) {
    return { ok: false, logoPath: null, error: "Session expired. Please sign in again." };
  }

  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, logoPath: null, error: "Please choose an image file (JPEG, PNG, or WebP)." };
  }

  const outbound = new FormData();
  outbound.append("logo", file);

  const reqHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    reqHeaders.set("X-BFF-Secret", secret);
  }

  try {
    const res = await fetch(`${getServerApiUrl()}/business/logo`, {
      method: "POST",
      headers: reqHeaders,
      body: outbound,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { logo_path?: string };
      error?: { message?: string; details?: { fields?: Record<string, string> } };
    } | null;

    if (res.ok && json?.success && json.data?.logo_path) {
      revalidatePath(`/sites/${slug}`);
      revalidatePath(`/sites/${slug}/admin/settings`);
      return { ok: true, logoPath: json.data.logo_path, error: null };
    }
    const fieldMsg = json?.error?.details?.fields?.logo;
    return {
      ok: false,
      logoPath: null,
      error: fieldMsg ?? json?.error?.message ?? "Logo upload failed.",
    };
  } catch {
    return { ok: false, logoPath: null, error: "Unable to reach the server to upload logo." };
  }
}
