import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SuperAdminPlansView } from "@/components/SuperAdminPlansView";
import { getSessionToken, requireSuperAdminSession } from "@/lib/session";
import { fetchSuperAdminPlans } from "@/lib/super-admin/plans";

async function PlansContent() {
  const [, token] = await Promise.all([requireSuperAdminSession(), getSessionToken()]);
  const plansRes = await fetchSuperAdminPlans(token ?? "");

  return (
    <>
      <section className="flex flex-col gap-2">
        <p className="caption-3 text-accent-strong">Subscription Plans</p>
        <h1 className="heading-4 text-fg">Plans &amp; Features</h1>
        <p className="body-3 text-fg-muted">
          Set the price, user limit, branding options, and included features for each plan.
        </p>
      </section>

      <SuperAdminPlansView
        initialPlans={plansRes.data?.plans ?? []}
        moduleCatalog={plansRes.data?.module_catalog ?? []}
        error={plansRes.error}
      />
    </>
  );
}

export default function SuperAdminPlansPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PlansContent />
    </Suspense>
  );
}
