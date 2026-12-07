import { type ReactNode, Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SuperAdminShell } from "@/components/SuperAdminShell";
import { appConfig } from "@/lib/config";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchPlatformMetrics } from "@/lib/super-admin/metrics";

async function SuperAdminShellGate({ children }: { children: ReactNode }) {
  const [user, token] = await Promise.all([requireSuperAdminSession(), getSessionToken()]);
  const metricsRes = await fetchPlatformMetrics(token ?? "");
  const pendingCount = metricsRes.data?.businesses.pending ?? 0;

  return (
    <SuperAdminShell
      userName={user.full_name}
      userEmail={user.email}
      timeZone={user.timezone}
      pendingCount={pendingCount}
      marketingUrl={appConfig.marketingUrl}
    >
      {children}
    </SuperAdminShell>
  );
}

export default function SuperAdminPortalLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SuperAdminShellGate>{children}</SuperAdminShellGate>
    </Suspense>
  );
}
