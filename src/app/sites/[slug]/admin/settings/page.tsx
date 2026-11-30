import { AlertCircle, ArrowLeft, ShieldAlert, Snowflake } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SignOutButton } from "@/components/SignOutButton";
import { StorefrontSettingsForm } from "@/components/StorefrontSettingsForm";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchCurrentBusiness } from "@/lib/api";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function SettingsContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);

  const adminUrl = tenantHref(slug, mode, "/admin");
  const storefrontUrl = tenantHref(slug, mode, "");
  const loginUrl = tenantHref(slug, mode, "/admin/login");

  if (user.role !== "business_admin") {
    return (
      <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-warning">
          <ShieldAlert aria-hidden="true" className="size-6" />
        </span>
        <h1 className="heading-5 text-fg">Administrator access required</h1>
        <p className="body-3 text-fg-muted">
          Only business administrators can edit storefront branding, service rates, and catalog settings.
        </p>
        <ButtonLink href={adminUrl} variant="primary" size="md">
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>Back to Admin Home</span>
        </ButtonLink>
      </div>
    );
  }

  const { business, error } = await fetchCurrentBusiness(token ?? "");

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <Snowflake aria-hidden="true" className="size-5 text-accent" />
            </span>
            <div className="min-w-0">
              <p className="truncate title-3 font-semibold text-fg">
                {business?.name ?? user.business?.name ?? slug}
              </p>
              <p className="caption-5 text-fg-muted">Storefront Customizer</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ButtonLink href={adminUrl} variant="ghost" size="sm">
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Admin Home</span>
            </ButtonLink>
            <SignOutButton redirectTo={loginUrl} />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10 md:px-6">
        <section className="flex flex-col gap-1">
          <p className="caption-3 text-accent-strong">Storefront Settings</p>
          <h1 className="heading-4 text-fg">Customize Your Public Storefront</h1>
          <p className="body-3 text-fg-muted">
            Configure your logo, brand colors, contact info, service areas, rates, and AC unit catalog.
          </p>
        </section>

        {error || !business ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-xl border border-destructive/40 bg-surface p-8 text-center"
          >
            <AlertCircle aria-hidden="true" className="size-6 text-destructive" />
            <p className="body-3 text-destructive">{error ?? "Unable to load storefront settings."}</p>
            <ButtonLink href={tenantHref(slug, mode, "/admin/settings")} variant="primary" size="sm">
              Retry
            </ButtonLink>
          </div>
        ) : (
          <StorefrontSettingsForm slug={slug} storefrontUrl={storefrontUrl} initial={business} />
        )}
      </div>
    </div>
  );
}

export default function StorefrontSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent params={params} />
    </Suspense>
  );
}
