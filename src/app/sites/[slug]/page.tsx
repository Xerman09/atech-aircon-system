import {
  AlertCircle,
  Clock,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Snowflake,
  Wrench,
} from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchPublicBusiness } from "@/lib/api";
import { appConfig } from "@/lib/config";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode } from "@/lib/session";

async function StorefrontContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    notFound();
  }

  const [mode, result] = await Promise.all([getRoutingMode(), fetchPublicBusiness(slug)]);
  if (result.notFound) {
    notFound();
  }

  const loginUrl = tenantHref(slug, mode, "/admin/login");
  const storefrontUrl = tenantHref(slug, mode, "");

  if (result.error || !result.business) {
    return (
      <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-destructive">
          <AlertCircle aria-hidden="true" className="size-6" />
        </span>
        <h1 className="heading-5 text-fg">Unable to load storefront</h1>
        <p role="alert" className="body-3 text-fg-muted">
          {result.error ?? "We could not load this business profile right now."}
        </p>
        <ButtonLink href={storefrontUrl} variant="primary" size="md">
          <RefreshCw aria-hidden="true" className="size-4" />
          <span>Retry</span>
        </ButtonLink>
      </div>
    );
  }

  const business = result.business;
  const locationParts = [business.address_line, business.barangay, business.city, business.province].filter(Boolean);

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <Snowflake aria-hidden="true" className="size-5 text-accent" />
            </span>
            <span className="truncate title-2 font-semibold text-fg">{business.name}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ButtonLink href={loginUrl} variant="secondary" size="sm">
              <Lock aria-hidden="true" className="size-4" />
              <span>Admin Sign In</span>
            </ButtonLink>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {business.status === "pending" && (
        <div className="border-b border-warning/30 bg-surface-muted">
          <div className="mx-auto flex max-w-6xl items-center gap-2.5 px-4 py-3 body-6 text-fg md:px-6">
            <Clock aria-hidden="true" className="size-4 shrink-0 text-warning" />
            <span>
              <strong>Workspace setup in progress.</strong> This business is awaiting platform verification before appearing in the public directory.
            </span>
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-12 md:px-6">
        <section className="rounded-2xl border border-border bg-primary p-8 text-on-primary md:p-12">
          <p className="caption-3 text-accent">Aircon Sales &amp; Servicing</p>
          <h1 className="mt-3 heading-3 text-on-primary">{business.name}</h1>
          <p className="mt-4 max-w-2xl body-lead text-on-primary/85">
            {locationParts.length > 0
              ? `Serving ${locationParts.join(", ")} with aircon installation, cleaning, preventive maintenance, and repair.`
              : "Aircon installation, cleaning, preventive maintenance, and repair services."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {business.phone && (
              <a
                href={`tel:${business.phone}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-strong px-4 py-2 button-md text-on-accent transition-colors duration-200 hover:opacity-90"
              >
                <Phone aria-hidden="true" className="size-4" />
                <span>{business.phone}</span>
              </a>
            )}
            {business.email && (
              <a
                href={`mailto:${business.email}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-on-primary/30 bg-on-primary/10 px-4 py-2 button-md text-on-primary transition-colors duration-200 hover:bg-on-primary/20"
              >
                <Mail aria-hidden="true" className="size-4" />
                <span>{business.email}</span>
              </a>
            )}
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2.5">
              <MapPin aria-hidden="true" className="size-5 text-accent-strong" />
              <h2 className="title-1 text-fg">Service Coverage &amp; Location</h2>
            </div>
            {locationParts.length > 0 && (
              <p className="body-3 text-fg-muted">{locationParts.join(", ")}</p>
            )}
            {business.coverage_areas.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {business.coverage_areas.map((area) => (
                  <li key={area.city} className="rounded-lg bg-surface-muted px-3 py-2 body-6 text-fg">
                    <span className="font-semibold">{area.city}</span>
                    {area.barangays.length > 0 && (
                      <span className="text-fg-muted"> — {area.barangays.join(", ")}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-6 text-fg-muted">
                Coverage areas will appear here once configured in the tenant storefront settings.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2.5">
              <Wrench aria-hidden="true" className="size-5 text-accent-strong" />
              <h2 className="title-1 text-fg">Online Booking &amp; Catalog</h2>
            </div>
            <p className="body-3 text-fg-muted">
              Custom service rates, AC unit catalog, and direct online inquiry booking are managed
              from the business admin portal.
            </p>
            <div className="mt-auto pt-2">
              <ButtonLink href={loginUrl} variant="secondary" size="sm">
                <Lock aria-hidden="true" className="size-4" />
                <span>Manage this storefront</span>
              </ButtonLink>
            </div>
          </div>
        </section>
      </div>

      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 body-6 text-fg-muted md:px-6">
          <span>{business.name}</span>
          <a href={appConfig.marketingUrl} className="text-accent-strong hover:underline">
            Powered by ATech Aircon
          </a>
        </div>
      </footer>
    </div>
  );
}

export default function TenantStorefrontPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StorefrontContent params={params} />
    </Suspense>
  );
}
