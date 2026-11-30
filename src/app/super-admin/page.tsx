import { Activity, Building2, CreditCard, ShieldCheck } from "lucide-react";
import { Suspense } from "react";
import { BrandMark } from "@/components/BrandMark";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { formatDateTime } from "@/lib/format";
import { requireSuperAdminSession } from "@/lib/session";

async function SuperAdminContent() {
  const user = await requireSuperAdminSession();

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <BrandMark label="ATech Super Admin" />
          <div className="flex items-center gap-2">
            <SignOutButton redirectTo="/super-admin/login" />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 md:px-6">
        <section className="flex flex-col gap-2">
          <p className="caption-3 text-accent-strong">Platform Command Center</p>
          <h1 className="heading-4 text-fg">Welcome, {user.full_name}</h1>
          <p className="body-3 text-fg-muted">
            Signed in as <span className="font-medium text-fg">{user.email}</span>
            {user.last_login_at ? ` • Last sign in: ${formatDateTime(user.last_login_at, user.timezone)}` : ""}
          </p>
        </section>

        <section aria-label="Phase 6 upcoming capabilities" className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <span className="inline-flex size-10 items-center justify-center rounded-lg bg-surface-muted text-accent-strong">
              <Building2 aria-hidden="true" className="size-5" />
            </span>
            <h2 className="title-2 text-fg">Tenant Approvals</h2>
            <p className="body-6 text-fg-muted">
              Review pending business registrations, activate storefronts, or suspend accounts.
              Scheduled for Phase 6.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <span className="inline-flex size-10 items-center justify-center rounded-lg bg-surface-muted text-accent-strong">
              <CreditCard aria-hidden="true" className="size-5" />
            </span>
            <h2 className="title-2 text-fg">Subscriptions</h2>
            <p className="body-6 text-fg-muted">
              Manage trial periods, active plans, and billing statuses per tenant. Scheduled for
              Phase 6.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <span className="inline-flex size-10 items-center justify-center rounded-lg bg-surface-muted text-accent-strong">
              <Activity aria-hidden="true" className="size-5" />
            </span>
            <h2 className="title-2 text-fg">Platform Metrics</h2>
            <p className="body-6 text-fg-muted">
              Monitor total active tenants, registrations, and system health. Scheduled for Phase 6.
            </p>
          </div>
        </section>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted p-4 body-6 text-fg-muted">
          <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-accent-strong" />
          <span>Super Admin session is verified server-side via httpOnly cookie authentication.</span>
        </div>
      </div>
    </div>
  );
}

export default function SuperAdminPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SuperAdminContent />
    </Suspense>
  );
}
