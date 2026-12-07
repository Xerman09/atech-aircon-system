"use server";

import { redirect } from "next/navigation";
import { apiFetch, type LoginPayload } from "@/lib/api";
import { isValidSlug, safeNextPath, tenantHref } from "@/lib/routing";
import {
  clearSessionCookie,
  getRoutingMode,
  getSessionToken,
  setSessionCookie,
} from "@/lib/session";

export interface LoginActionState {
  error: string | null;
  fieldErrors: {
    email?: string;
    password?: string;
  };
}

function validateCredentials(formData: FormData): {
  email: string;
  password: string;
  rememberMe: boolean;
  fieldErrors: LoginActionState["fieldErrors"];
} {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const rememberMe = formData.get("remember_me") === "on";
  const fieldErrors: LoginActionState["fieldErrors"] = {};

  if (!email) {
    fieldErrors.email = "Enter your email address.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  if (!password) {
    fieldErrors.password = "Enter your password.";
  }

  return { email, password, rememberMe, fieldErrors };
}

export async function loginTenantAction(
  slug: string,
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  if (!isValidSlug(slug)) {
    return { error: "Invalid business address.", fieldErrors: {} };
  }

  const { email, password, rememberMe, fieldErrors } = validateCredentials(formData);
  if (fieldErrors.email || fieldErrors.password) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const res = await apiFetch<LoginPayload>("/auth/login", {
    method: "POST",
    body: { email, password, business_slug: slug, remember_me: rememberMe },
  });

  if (!res.ok || !res.data) {
    return {
      error: res.errorMessage ?? "Invalid email, password or business.",
      fieldErrors: {},
    };
  }

  await setSessionCookie(res.data.token, res.data.expires_at, rememberMe);

  const mode = await getRoutingMode();
  const defaultDest = tenantHref(slug, mode, "/admin");
  const nextRaw = String(formData.get("next") ?? "");
  const destination = safeNextPath(nextRaw, defaultDest, defaultDest);

  redirect(destination);
}

export async function loginSuperAdminAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const { email, password, rememberMe, fieldErrors } = validateCredentials(formData);
  if (fieldErrors.email || fieldErrors.password) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const res = await apiFetch<LoginPayload>("/auth/login", {
    method: "POST",
    body: { email, password, remember_me: rememberMe },
  });

  if (!res.ok || !res.data) {
    return {
      error: res.errorMessage ?? "Invalid email or password.",
      fieldErrors: {},
    };
  }

  if (res.data.user.role !== "super_admin") {
    await apiFetch("/auth/logout", { method: "POST", token: res.data.token });
    return {
      error: "This portal is restricted to ATech platform administrators.",
      fieldErrors: {},
    };
  }

  await setSessionCookie(res.data.token, res.data.expires_at, rememberMe);

  const nextRaw = String(formData.get("next") ?? "");
  const destination = safeNextPath(nextRaw, "/super-admin", "/super-admin");
  redirect(destination);
}

export async function logoutAction(redirectTo: string): Promise<void> {
  const token = await getSessionToken();
  if (token) {
    await apiFetch("/auth/logout", { method: "POST", token });
  }
  await clearSessionCookie();

  const safeDest =
    redirectTo.startsWith("/") && !redirectTo.startsWith("//") && !redirectTo.includes("\\")
      ? redirectTo
      : "/";
  redirect(safeDest);
}
