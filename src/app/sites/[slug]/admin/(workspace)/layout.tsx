import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { TenantAdminShell } from "@/components/TenantAdminShell";
import { fetchTenantModules } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";
import { buildTenantNav } from "@/lib/tenant-nav";

async function TenantAdminShellGate({ params, children }: { params: Promise<{ slug: string }>; children: ReactNode }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    notFound();
  }
  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  const isAdmin = user.role === "business_admin";

  return (
    <TenantAdminShell
      businessName={user.business?.name ?? slug}
      userName={user.full_name}
      userEmail={user.email}
      roleLabel={isAdmin ? "Business admin" : "Staff"}
      groups={buildTenantNav(slug, mode, modules, isAdmin)}
      storefrontUrl={tenantHref(slug, mode, "")}
      loginUrl={tenantHref(slug, mode, "/admin/login")}
    >
      {children}
    </TenantAdminShell>
  );
}

export default function TenantAdminLayout({ params, children }: { params: Promise<{ slug: string }>; children: ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TenantAdminShellGate params={params}>{children}</TenantAdminShellGate>
    </Suspense>
  );
}
