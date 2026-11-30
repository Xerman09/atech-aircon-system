import {
  AlertCircle,
  CalendarCheck,
  Clock,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Snowflake,
  Sparkles,
  Wrench,
} from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { PublicInquiryForm } from "@/components/PublicInquiryForm";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchPublicBusiness } from "@/lib/api";
import { isValidHexColor, pickReadableForeground, resolveAssetUrl } from "@/lib/color";
import { appConfig } from "@/lib/config";
import { formatMoney } from "@/lib/format";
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
  const logoUrl = resolveAssetUrl(business.logo_path);

  // Tenant-overridden brand colors with WCAG-verified foreground contrast
  const heroBg = isValidHexColor(business.primary_color) ? business.primary_color : "#0F294A";
  const heroFg = pickReadableForeground(heroBg);
  const accentBg = isValidHexColor(business.accent_color) ? business.accent_color : "#0369A1";
  const accentFg = pickReadableForeground(accentBg);

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {logoUrl ? (
              <span className="inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logoUrl} alt={`${business.name} logo`} className="size-full object-contain p-0.5" />
              </span>
            ) : (
              <span
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: heroBg, color: heroFg }}
              >
                <Snowflake aria-hidden="true" className="size-5" />
              </span>
            )}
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

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-10 md:px-6 md:py-12">
        {/* Hero */}
        <section
          className="rounded-2xl border border-border p-8 md:p-12"
          style={{ backgroundColor: heroBg, color: heroFg }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 caption-5 font-semibold"
              style={{ backgroundColor: accentBg, color: accentFg }}
            >
              <Snowflake aria-hidden="true" className="size-3.5" />
              <span>Aircon Sales &amp; Servicing</span>
            </span>
            {business.business_hours && (
              <span className="inline-flex items-center gap-1.5 caption-5 opacity-90">
                <Clock aria-hidden="true" className="size-3.5" />
                <span>{business.business_hours}</span>
              </span>
            )}
          </div>

          <h1 className="mt-4 heading-3" style={{ color: heroFg }}>
            {business.name}
          </h1>
          <p className="mt-3 max-w-2xl body-lead opacity-90">
            {business.tagline ??
              (locationParts.length > 0
                ? `Serving ${locationParts.join(", ")} with aircon installation, cleaning, preventive maintenance, and repair.`
                : "Aircon installation, cleaning, preventive maintenance, and repair services.")}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#inquire"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 button-md transition-opacity duration-200 hover:opacity-90"
              style={{ backgroundColor: accentBg, color: accentFg }}
            >
              <CalendarCheck aria-hidden="true" className="size-4" />
              <span>Book a Service</span>
            </a>
            {business.phone && (
              <a
                href={`tel:${business.phone}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 py-2 button-md transition-opacity duration-200 hover:opacity-85"
                style={{ borderColor: `${heroFg}44`, color: heroFg }}
              >
                <Phone aria-hidden="true" className="size-4" />
                <span>{business.phone}</span>
              </a>
            )}
            {business.email && (
              <a
                href={`mailto:${business.email}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 py-2 button-md transition-opacity duration-200 hover:opacity-85"
                style={{ borderColor: `${heroFg}44`, color: heroFg }}
              >
                <Mail aria-hidden="true" className="size-4" />
                <span>{business.email}</span>
              </a>
            )}
          </div>
        </section>

        {/* About */}
        {business.about && (
          <section aria-label="About" className="rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <h2 className="title-1 text-fg">About {business.name}</h2>
            <p className="mt-3 max-w-prose body-3 whitespace-pre-line text-fg-muted">{business.about}</p>
          </section>
        )}

        {/* Service Rates */}
        <section aria-label="Service rates" className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Wrench aria-hidden="true" className="size-5 text-accent-strong" />
            <h2 className="heading-6 text-fg">Service Rates</h2>
          </div>
          {business.service_rates.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {business.service_rates.map((rate) => (
                <div
                  key={rate.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
                >
                  <div>
                    <h3 className="title-3 font-semibold text-fg">{rate.name}</h3>
                    {rate.description && (
                      <p className="mt-1.5 body-6 text-fg-muted">{rate.description}</p>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1.5 border-t border-border pt-3">
                    <span className="title-1 font-bold text-fg tabular-nums">
                      {formatMoney(rate.price, business.currency)}
                    </span>
                    {rate.unit && <span className="caption-5 text-fg-muted">/ {rate.unit}</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-surface p-6 body-6 text-fg-muted">
              Service rates will be listed here once published by {business.name}. Contact us directly for a quote.
            </div>
          )}
        </section>

        {/* AC Unit Catalog */}
        <section aria-label="AC unit catalog" className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Snowflake aria-hidden="true" className="size-5 text-accent-strong" />
            <h2 className="heading-6 text-fg">Aircon Units for Sale</h2>
          </div>
          {business.ac_catalog.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {business.ac_catalog.map((unit) => (
                <div
                  key={unit.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="caption-3 text-accent-strong">{unit.brand}</span>
                      {unit.inverter && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-semibold text-success">
                          <Sparkles aria-hidden="true" className="size-3" />
                          <span>Inverter</span>
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 title-3 font-semibold text-fg">{unit.model}</h3>
                    <p className="mt-1 caption-5 text-fg-muted">
                      {unit.type} &middot; {unit.hp}
                    </p>
                    {unit.description && (
                      <p className="mt-2 body-6 text-fg-muted">{unit.description}</p>
                    )}
                  </div>
                  <div className="border-t border-border pt-3">
                    <span className="title-1 font-bold text-fg tabular-nums">
                      {formatMoney(unit.price, business.currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-surface p-6 body-6 text-fg-muted">
              Aircon units for sale will appear here once added to the catalog.
            </div>
          )}
        </section>

        {/* Coverage Areas & Location */}
        <section aria-label="Coverage areas" className="rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-2.5">
            <MapPin aria-hidden="true" className="size-5 text-accent-strong" />
            <h2 className="title-1 text-fg">Service Coverage &amp; Location</h2>
          </div>
          {locationParts.length > 0 && (
            <p className="mt-2 body-3 text-fg-muted">{locationParts.join(", ")}</p>
          )}
          {business.coverage_areas.length > 0 ? (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {business.coverage_areas.map((area) => (
                <li key={area.city} className="rounded-lg bg-surface-muted px-4 py-3 body-6 text-fg">
                  <span className="font-semibold">{area.city}</span>
                  {area.barangays.length > 0 && (
                    <span className="text-fg-muted"> — {area.barangays.join(", ")}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 body-6 text-fg-muted">
              Coverage areas will appear here once configured in storefront settings.
            </p>
          )}
        </section>

        {/* Public Inquiry & Booking Form */}
        <section id="inquire" aria-label="Book a service" className="scroll-mt-24">
          <PublicInquiryForm
            slug={business.slug}
            businessName={business.name}
            timeZone={business.timezone}
          />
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
