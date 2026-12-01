import { ArrowLeft, GlobeLock, KeyRound, ShieldCheck, Terminal } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BrandMark, BrandMarkIcon } from "@/components/BrandMark";
import { LoginForm } from "@/components/LoginForm";
import { PageSkeleton } from "@/components/PageSkeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { loginSuperAdminAction } from "@/lib/auth-actions";
import { appConfig } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";

const SECURITY_CONTROLS = [
  {
    icon: ShieldCheck,
    title: "Strict role-locked authentication",
    detail: "Only active super_admin accounts are permitted; non-platform credentials are revoked immediately.",
  },
  {
    icon: KeyRound,
    title: "HttpOnly sessions & audit chain",
    detail: "Sign-ins, approvals, plan updates, and suspensions write to tamper-evident audit logs.",
  },
  {
    icon: GlobeLock,
    title: "Root-domain isolation",
    detail: "Blocked on all tenant storefronts and subdomains to preserve strict control-plane separation.",
  },
] as const;

async function SuperAdminLoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [query, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (user?.role === "super_admin") {
    redirect("/super-admin");
  }

  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark label="ATech Super Admin" />
            <span className="hidden rounded-md border border-border bg-surface-muted px-2 py-0.5 caption-5 font-medium text-fg-muted sm:inline-flex">
              Control Plane
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ButtonLink href="/" variant="ghost" size="sm">
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Portal Home</span>
              <span className="sm:hidden">Home</span>
            </ButtonLink>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-8 md:px-6 md:py-12">
        <div className="grid w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-lg lg:grid-cols-12 dark:shadow-none">
          {/* Left Governance & Security Panel (below form on mobile, left on desktop) */}
          <aside className="order-2 flex flex-col justify-between gap-8 bg-primary p-6 text-on-primary sm:p-8 lg:order-1 lg:col-span-5 lg:p-10">
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <BrandMarkIcon className="size-10 shrink-0" />
                <div>
                  <p className="caption-5 font-semibold tracking-wider uppercase opacity-80">
                    ATech Aircon SaaS
                  </p>
                  <p className="title-3 font-bold">Platform Governance</p>
                </div>
              </div>

              <div>
                <h2 className="heading-6 text-on-primary">
                  Centralized operations &amp; tenant oversight
                </h2>
                <p className="mt-2 body-6 opacity-85">
                  Review newly registered aircon service shops, manage subscription entitlements, and monitor system audit activity.
                </p>
              </div>

              <ul className="flex flex-col gap-4 border-t border-white/15 pt-6">
                {SECURITY_CONTROLS.map(({ icon: Icon, title, detail }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                      <Icon aria-hidden="true" className="size-4 text-sky-300" />
                    </span>
                    <div className="min-w-0">
                      <p className="caption-5 font-semibold">{title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed opacity-80">{detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-xs opacity-80">
              <span>Asia/Manila (UTC+8)</span>
              <span>RA 10173 Audit Ready</span>
            </div>
          </aside>

          {/* Right Authentication Card (above fold on mobile, right on desktop) */}
          <section className="order-1 flex flex-col justify-center p-6 sm:p-8 lg:order-2 lg:col-span-7 lg:p-10">
            <div className="mx-auto w-full max-w-md">
              <p className="caption-3 text-accent-strong">Platform Administration</p>
              <h1 className="mt-1.5 heading-4 text-fg">ATech Super Admin Sign In</h1>
              <p className="mt-2 body-6 text-fg-muted">
                Restricted to authorized ATech platform administrators.
              </p>

              {query.next && (
                <p className="mt-4 rounded-lg border border-border bg-surface-muted px-3.5 py-2.5 caption-5 text-fg-muted">
                  Please sign in to continue to <span className="font-medium text-fg">{query.next}</span>.
                </p>
              )}

              <div className="mt-6">
                <LoginForm
                  action={loginSuperAdminAction}
                  submitLabel="Sign in as Super Admin"
                  emailPlaceholder="admin@atech.com"
                  nextPath={query.next}
                />
              </div>

              <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5 caption-5 text-fg-muted">
                <p className="flex items-center gap-2">
                  <Terminal aria-hidden="true" className="size-3.5 shrink-0 text-accent-strong" />
                  <span>
                    Provision new accounts via CLI:{" "}
                    <code className="rounded bg-surface-muted px-1.5 py-0.5 text-fg">
                      php bin/create-super-admin.php
                    </code>
                  </span>
                </p>
                <p>
                  Looking for a business shop workspace?{" "}
                  <Link href="/" className="font-semibold text-accent-strong hover:underline">
                    Return to Tenant Portal
                  </Link>{" "}
                  or visit{" "}
                  <a href={appConfig.marketingUrl} className="font-semibold text-accent-strong hover:underline">
                    ATech Directory
                  </a>
                  .
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default function SuperAdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton headingWidth="w-48" />}>
      <SuperAdminLoginContent searchParams={searchParams} />
    </Suspense>
  );
}
