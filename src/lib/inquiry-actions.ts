"use server";

import { apiFetch } from "@/lib/api";
import { isValidSlug } from "@/lib/routing";

export type ServiceTypeCode =
  | "cleaning"
  | "installation"
  | "repair"
  | "pms"
  | "freon_charging"
  | "inspection"
  | "unit_purchase"
  | "other";

export interface PublicInquiryPayload {
  full_name: string;
  phone: string;
  email: string | null;
  address_line: string | null;
  barangay: string | null;
  city: string | null;
  service_type: ServiceTypeCode;
  preferred_date: string | null;
  message: string | null;
  consent_given: boolean;
  /** Cloudflare Turnstile token; null when no site key is configured (local development). */
  bot_token: string | null;
}

export interface SubmittedInquiry {
  id: number;
  business_slug: string;
  service_type: ServiceTypeCode;
  preferred_date: string | null;
  status: string;
  created_at: string | null;
}

export async function submitPublicInquiryAction(
  slug: string,
  payload: PublicInquiryPayload,
): Promise<{
  ok: boolean;
  inquiry: SubmittedInquiry | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}> {
  if (!isValidSlug(slug)) {
    return { ok: false, inquiry: null, error: "Invalid business address.", fieldErrors: {} };
  }

  const res = await apiFetch<SubmittedInquiry>(
    `/public/businesses/${encodeURIComponent(slug)}/inquiries`,
    {
      method: "POST",
      body: payload,
    },
  );

  if (!res.ok || !res.data) {
    const fields =
      res.details && typeof res.details.fields === "object" && res.details.fields !== null
        ? (res.details.fields as Record<string, string>)
        : {};
    return {
      ok: false,
      inquiry: null,
      error: res.errorMessage ?? "Unable to submit your inquiry right now. Please try again.",
      fieldErrors: fields,
    };
  }

  return { ok: true, inquiry: res.data, error: null, fieldErrors: {} };
}
