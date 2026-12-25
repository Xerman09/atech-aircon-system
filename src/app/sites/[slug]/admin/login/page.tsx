import { ArrowLeft, Snowflake } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { GuidesMenu } from "@/components/GuidesMenu";
import { LoginForm } from "@/components/LoginForm";
import { PageSkeleton } from "@/components/PageSkeleton";
import { signInManual } from "@/components/SignInManual";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchPublicBusiness } from "@/lib/api";
import { loginTenantAction } from "@/lib/auth-actions";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getCurrentUser, getRoutingMode } from "@/lib/session";

async function TenantLoginContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ registered?: string; next?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!isValidSlug(slug)) {
    notFound();
  }

  const [mode, bizResult, user] = await Promise.all([
    getRoutingMode(),
    fetchPublicBusiness(slug),
    getCurrentUser(),
  ]);

  if (bizResult.notFound) {
    notFound();
  }

  const adminUrl = tenantHref(slug, mode, "/admin");
  const storefrontUrl = tenantHref(slug, mode, "");

  if (user && user.business?.slug === slug) {
    redirect(adminUrl);
  }

  const businessName = bizResult.business?.name ?? slug;
  const boundAction = loginTenantAction.bind(null, slug);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <Snowflake aria-hidden="true" className="size-5 text-accent" />
            </span>
            <span className="truncate title-2 font-semibold text-fg">{businessName}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ButtonLink href={storefrontUrl} variant="ghost" size="sm" className="min-w-11">
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span className="max-sm:sr-only">Storefront</span>
            </ButtonLink>
            <GuidesMenu label="Sign in guide" shortLabel="Guide" manuals={[signInManual]} />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-md sm:p-8 dark:shadow-none">
          <p className="caption-3 text-accent-strong">Business Admin Portal</p>
          <h1 className="mt-2 heading-5 text-fg">Sign in to {businessName}</h1>
          <p className="mt-2 body-6 text-fg-muted">
            Use your business admin or staff account to manage customers, service logs, and invoices.
          </p>

          <div className="mt-6">
            <LoginForm
              action={boundAction}
              submitLabel="Sign in to workspace"
              nextPath={query.next}
              showRegisteredBanner={query.registered === "1"}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TenantLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ registered?: string; next?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton headingWidth="w-44" />}>
      <TenantLoginContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
