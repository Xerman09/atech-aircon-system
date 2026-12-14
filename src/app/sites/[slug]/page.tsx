import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Check,
  Clock,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrandMarkIcon } from "@/components/BrandMark";
import { CustomStorefrontBlock } from "@/components/CustomStorefrontBlock";
import { PageSkeleton } from "@/components/PageSkeleton";
import { PublicInquiryForm } from "@/components/PublicInquiryForm";
import { StorefrontActionLink } from "@/components/StorefrontActionLink";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchPublicBusiness } from "@/lib/api";
import { isValidHexColor, pickReadableForeground, resolveAssetUrl } from "@/lib/color";
import { appConfig } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import type { ServiceTypeCode } from "@/lib/inquiry-actions";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode } from "@/lib/session";
import { resolveStorefrontLayout, type StorefrontBlock } from "@/lib/storefront-blocks";
import { sanitizeStorefrontCss } from "@/lib/storefront-sanitize";
import { businessInitials, inferServiceCodeFromName } from "@/lib/storefront-helpers";

const CORE_SERVICES: {
  id: string;
  title: string;
  serviceCode: ServiceTypeCode;
  image: string;
  alt: string;
  summary: string;
  highlights: string[];
}[] = [
  {
    id: "cleaning",
    title: "General & Chemical Cleaning",
    serviceCode: "cleaning",
    image: "/images/service-cleaning.jpg",
    alt: "HVAC technician applying protective wash cover to perform split-type aircon deep cleaning",
    summary: "Indoor coil flush, blower wheel descaling, drain line clearing, and airflow check.",
    highlights: ["Protective drip bag setup", "Coil & filter sanitization", "Cooling temp check"],
  },
  {
    id: "repair",
    title: "Diagnostics, Repair & Freon",
    serviceCode: "repair",
    image: "/images/service-repair.jpg",
    alt: "HVAC technician checking refrigerant manifold gauges on an outdoor aircon condenser",
    summary: "Electrical troubleshooting, leak detection, refrigerant recharge, and compressor diagnostics.",
    highlights: ["Manifold gauge testing", "Board & sensor checks", "Preventive PMS options"],
  },
  {
    id: "installation",
    title: "Unit Installation & Relocation",
    serviceCode: "installation",
    image: "/images/service-install.jpg",
    alt: "Technician mounting an indoor inverter split-type aircon bracket cleanly on a bedroom wall",
    summary: "Level wall mounting, flare connections, vacuuming, commissioning, and clean pull-downs.",
    highlights: ["Split, window & cassette", "Clean copper routing", "Vacuum & leak test"],
  },
];

const SUPPORTED_UNIT_TYPES = [
  "Split-Type Inverter",
  "Window Type",
  "Floor-Mounted",
  "Ceiling Cassette",
];

function ShopBadge({
  logoUrl,
  initials,
  businessName,
  heroBg,
  heroFg,
  sizeClass = "size-10",
}: {
  logoUrl: string | null;
  initials: string;
  businessName: string;
  heroBg: string;
  heroFg: string;
  sizeClass?: string;
}) {
  if (logoUrl) {
    return (
      <span
        className={`inline-flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white shadow-sm`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt={`${businessName} logo`} className="size-full object-contain p-1" />
      </span>
    );
  }
  return (
    <span
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-xl text-sm font-bold tracking-tight shadow-sm`}
      style={{ backgroundColor: heroBg, color: heroFg }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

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
  const cityLabel = [business.barangay, business.city, business.province].filter(Boolean).join(", ");
  const logoUrl = resolveAssetUrl(business.logo_path);
  const initials = businessInitials(business.name);

  // Tenant-customized brand colors with WCAG-verified readable foreground contrast
  const heroBg = isValidHexColor(business.primary_color) ? business.primary_color : "#0F294A";
  const heroFg = pickReadableForeground(heroBg);
  const accentBg = isValidHexColor(business.accent_color) ? business.accent_color : "#0369A1";
  const accentFg = pickReadableForeground(accentBg);

  const publishedPrices = business.service_rates
    .map((r) => Number(r.price))
    .filter((p) => Number.isFinite(p) && p > 0);
  const lowestRate = publishedPrices.length > 0 ? Math.min(...publishedPrices) : null;
  const barangayCount = business.coverage_areas.reduce((sum, a) => sum + a.barangays.length, 0);
  const visibleBlocks = resolveStorefrontLayout(business.storefront_layout).filter((b) => b.visible);
  const hasVisibleServicesBlock = visibleBlocks.some((b) => b.type === "services");
  const safeCustomCss = sanitizeStorefrontCss(business.storefront_custom_css, 15000);

  return (
    <div className="storefront-canvas flex flex-1 flex-col bg-canvas">
      {safeCustomCss && <style dangerouslySetInnerHTML={{ __html: safeCustomCss }} />}
      {/* Top Utility Bar + Sticky Navigation Header */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="hidden sm:block" style={{ backgroundColor: heroBg, color: heroFg }}>
          <div className="mx-auto flex h-9 w-full max-w-6xl items-center justify-between gap-4 px-4 caption-5 md:px-6">
            <div className="flex min-w-0 items-center gap-4">
              {cityLabel && (
                <span className="inline-flex items-center gap-1.5 truncate opacity-95">
                  <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="truncate">{cityLabel}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 truncate opacity-90">
                <Clock aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="truncate">{business.business_hours ?? "Scheduling by inquiry"}</span>
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-4">
              {business.phone && (
                <a href={`tel:${business.phone}`} className="inline-flex items-center gap-1.5 font-semibold hover:underline">
                  <Phone aria-hidden="true" className="size-3.5" />
                  <span>{business.phone}</span>
                </a>
              )}
              {business.email && (
                <a href={`mailto:${business.email}`} className="hidden items-center gap-1.5 opacity-95 hover:underline md:inline-flex">
                  <Mail aria-hidden="true" className="size-3.5" />
                  <span>{business.email}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <nav aria-label="Shop navigation" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <a href="#top" className="flex min-h-11 min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <ShopBadge
              logoUrl={logoUrl}
              initials={initials}
              businessName={business.name}
              heroBg={heroBg}
              heroFg={heroFg}
            />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate title-3 font-bold text-fg">{business.name}</span>
              {business.city && (
                <span className="hidden truncate caption-5 text-fg-muted sm:block">
                  {business.city}{business.province ? `, ${business.province}` : ""}
                </span>
              )}
            </span>
          </a>

          <ul className="hidden items-center gap-1 md:flex">
            <li>
              <a
                href="#services"
                className="inline-flex min-h-11 items-center rounded-lg px-3.5 title-4 text-fg-muted transition-colors duration-200 hover:bg-surface-muted hover:text-fg"
              >
                Services
              </a>
            </li>
            <li>
              <a
                href="#units"
                className="inline-flex min-h-11 items-center rounded-lg px-3.5 title-4 text-fg-muted transition-colors duration-200 hover:bg-surface-muted hover:text-fg"
              >
                AC Units
              </a>
            </li>
            <li>
              <a
                href="#coverage"
                className="inline-flex min-h-11 items-center rounded-lg px-3.5 title-4 text-fg-muted transition-colors duration-200 hover:bg-surface-muted hover:text-fg"
              >
                Coverage
              </a>
            </li>
            {business.about && (
              <li>
                <a
                  href="#about"
                  className="inline-flex min-h-11 items-center rounded-lg px-3.5 title-4 text-fg-muted transition-colors duration-200 hover:bg-surface-muted hover:text-fg"
                >
                  About
                </a>
              </li>
            )}
          </ul>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href="#inquire"
              className="hidden min-h-11 items-center gap-1.5 rounded-lg px-4 py-2 button-sm font-semibold shadow-sm transition-opacity duration-200 hover:opacity-90 sm:inline-flex"
              style={{ backgroundColor: heroBg, color: heroFg }}
            >
              <CalendarCheck aria-hidden="true" className="size-4" />
              <span>Book a Service</span>
            </a>
            <ButtonLink href={loginUrl} variant="secondary" size="sm">
              <Lock aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Admin Sign In</span>
              <span className="sm:hidden">Admin</span>
            </ButtonLink>
            <ThemeToggle />
          </div>
        </nav>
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

      <main className="flex flex-1 flex-col gap-12 pb-12">
        {visibleBlocks.map((block: StorefrontBlock) => {
          if (
            block.type === "promo_banner" ||
            block.type === "rich_text" ||
            block.type === "faq" ||
            block.type === "cta_callout" ||
            block.type === "custom_html"
          ) {
            return (
              <div key={block.id} className="mx-auto w-full max-w-6xl px-4 md:px-6">
                <CustomStorefrontBlock
                  block={block}
                  heroBg={heroBg}
                  heroFg={heroFg}
                  accentBg={accentBg}
                  accentFg={accentFg}
                />
              </div>
            );
          }

          if (block.type === "hero") {
            return (
              <section key={block.id} id="top" className="border-b border-border bg-surface">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 py-10 md:px-6 md:py-14 lg:grid-cols-12 lg:gap-12">
          <div className="flex min-w-0 flex-col items-start gap-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1 caption-5 font-semibold"
                style={{ backgroundColor: accentBg, color: accentFg }}
              >
                <Snowflake aria-hidden="true" className="size-3.5" />
                <span>Aircon Sales &amp; Servicing</span>
              </span>
              {lowestRate !== null && (
                <span className="inline-flex items-center rounded-md border border-border bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-fg tabular-nums">
                  Services from {formatMoney(lowestRate, business.currency)}
                </span>
              )}
            </div>

            <h1 className="heading-1 text-fg">{block.data.heading || business.name}</h1>

            <p className="max-w-xl body-lead text-fg-muted">
              {business.tagline ??
                (locationParts.length > 0
                  ? `Serving ${locationParts.join(", ")} with dependable aircon cleaning, installation, preventive maintenance (PMS), and repair.`
                  : "Reliable aircon installation, deep cleaning, preventive maintenance (PMS), and diagnostics tailored for homes and commercial spaces.")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#inquire"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-5 py-2.5 button-md font-semibold shadow-sm transition-opacity duration-200 hover:opacity-90"
                style={{ backgroundColor: heroBg, color: heroFg }}
              >
                <CalendarCheck aria-hidden="true" className="size-4" />
                <span>Book a Service</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </a>
              {business.phone && (
                <a
                  href={`tel:${business.phone}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 button-md text-fg transition-colors duration-200 hover:bg-surface-muted"
                >
                  <Phone aria-hidden="true" className="size-4 text-accent-strong" />
                  <span>{business.phone}</span>
                </a>
              )}
              {business.email && (
                <a
                  href={`mailto:${business.email}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface-muted px-4 py-2.5 button-sm text-fg transition-colors duration-200 hover:border-border-strong"
                >
                  <Mail aria-hidden="true" className="size-4 text-accent-strong" />
                  <span className="truncate">{business.email}</span>
                </a>
              )}
            </div>

            {/* Supported AC Unit Types Strip */}
            <div className="w-full rounded-xl border border-border bg-surface-muted p-4">
              <p className="caption-5 font-semibold text-fg">Units we clean, repair &amp; install</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {SUPPORTED_UNIT_TYPES.map((unitType) => (
                  <span
                    key={unitType}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 caption-5 font-medium text-fg"
                  >
                    <Check aria-hidden="true" className="size-3.5 text-success" />
                    <span>{unitType}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Framed Authentic Service Photo + Shop Readiness Card */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-surface p-2 shadow-md dark:shadow-none">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
                <Image
                  src="/images/hero-ac-service.jpg"
                  alt={`Aircon technician servicing a split-type unit for ${business.name}`}
                  fill
                  priority
                  sizes="(min-width: 1024px) 540px, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 border-t border-border p-4 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md"
                    style={{ backgroundColor: accentBg, color: accentFg }}
                  >
                    <MapPin aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="caption-5 font-semibold text-fg">Service Zone</p>
                    <p className="truncate caption-5 text-fg-muted">
                      {business.coverage_areas.length > 0
                        ? `${business.coverage_areas.length} ${business.coverage_areas.length === 1 ? "city" : "cities"}${barangayCount > 0 ? ` (${barangayCount} areas)` : ""}`
                        : cityLabel || "Direct inquiry"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md"
                    style={{ backgroundColor: accentBg, color: accentFg }}
                  >
                    <Clock aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="caption-5 font-semibold text-fg">Shop Hours</p>
                    <p className="caption-5 text-fg-muted">
                      {business.business_hours ?? "By appointment"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md"
                    style={{ backgroundColor: accentBg, color: accentFg }}
                  >
                    <ShieldCheck aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="caption-5 font-semibold text-fg">Booking Safety</p>
                    <p className="truncate caption-5 text-fg-muted">RA 10173 Protected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
              </section>
            );
          }

          if (block.type === "services" || (block.type === "service_rates" && !hasVisibleServicesBlock)) {
            return (
              <div key={block.id} className="mx-auto w-full max-w-6xl px-4 md:px-6">
                {/* Services & Published Rates */}
                <section id="services" aria-label="Service rates" className="scroll-mt-28 flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="caption-3 text-accent-strong">What we service</p>
              <h2 className="mt-1 heading-5 text-fg">
                {block.data.heading || (business.service_rates.length > 0 ? "Service Rates & Packages" : "Core Aircon Services")}
              </h2>
            </div>
            <StorefrontActionLink
              serviceCode="inspection"
              className="inline-flex min-h-11 items-center gap-1.5 caption-5 font-semibold text-accent-strong hover:underline"
            >
              <span>Need an on-site estimate?</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </StorefrontActionLink>
          </div>

          {business.service_rates.length > 0 ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {business.service_rates.map((rate) => {
                  const matchedCode = inferServiceCodeFromName(rate.name);
                  const unitNote = `Booking inquiry: ${rate.name} (${formatMoney(rate.price, business.currency)}${rate.unit ? ` / ${rate.unit}` : ""})`;
                  return (
                    <article
                      key={rate.id}
                      className="flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-sm dark:shadow-none"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="title-2 font-semibold text-fg">{rate.name}</h3>
                          <span
                            aria-hidden="true"
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg"
                            style={{ backgroundColor: accentBg, color: accentFg }}
                          >
                            <Wrench className="size-4" />
                          </span>
                        </div>
                        {rate.description && (
                          <p className="mt-2 body-6 text-fg-muted">{rate.description}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                        <div className="flex items-baseline gap-1.5">
                          <span className="title-1 font-bold text-fg tabular-nums">
                            {formatMoney(rate.price, business.currency)}
                          </span>
                          {rate.unit && <span className="caption-5 text-fg-muted">/ {rate.unit}</span>}
                        </div>
                        <StorefrontActionLink
                          serviceCode={matchedCode}
                          note={unitNote}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3.5 py-2 button-sm font-semibold transition-opacity duration-200 hover:opacity-90"
                          style={{ backgroundColor: heroBg, color: heroFg }}
                        >
                          <span>Book</span>
                          <ArrowRight aria-hidden="true" className="size-3.5" />
                        </StorefrontActionLink>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {CORE_SERVICES.map((svc) => (
                <article
                  key={svc.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm dark:shadow-none"
                >
                  <div className="relative aspect-[16/10] bg-surface-muted">
                    <Image
                      src={svc.image}
                      alt={svc.alt}
                      fill
                      sizes="(min-width: 768px) 360px, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div>
                      <h3 className="title-2 font-semibold text-fg">{svc.title}</h3>
                      <p className="mt-2 body-6 text-fg-muted">{svc.summary}</p>
                      <ul className="mt-3 flex flex-col gap-1.5">
                        {svc.highlights.map((item) => (
                          <li key={item} className="inline-flex items-center gap-2 caption-5 text-fg">
                            <Check aria-hidden="true" className="size-3.5 shrink-0 text-success" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <StorefrontActionLink
                      serviceCode={svc.serviceCode}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 button-sm font-semibold text-fg transition-colors duration-200 hover:bg-surface-muted"
                    >
                      <span>Request quote</span>
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </StorefrontActionLink>
                  </div>
                </article>
              ))}
            </div>
          )}
                </section>
              </div>
            );
          }

          if (block.type === "ac_catalog") {
            return (
              <div key={block.id} className="mx-auto w-full max-w-6xl px-4 md:px-6">
                {/* AC Unit Catalog */}
                <section id="units" aria-label="AC unit catalog" className="scroll-mt-28 flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="caption-3 text-accent-strong">Equipment supply</p>
              <h2 className="mt-1 heading-5 text-fg">{block.data.heading || "Aircon Units for Sale"}</h2>
            </div>
            {business.ac_catalog.length > 0 && (
              <span className="caption-5 text-fg-muted">
                {business.ac_catalog.length} {business.ac_catalog.length === 1 ? "model" : "models"} available
              </span>
            )}
          </div>

          {business.ac_catalog.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {business.ac_catalog.map((unit) => (
                <article
                  key={unit.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-sm dark:shadow-none"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-accent-strong">
                        {unit.brand}
                      </span>
                      {unit.inverter && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-success">
                          <Sparkles aria-hidden="true" className="size-3" />
                          <span>Inverter</span>
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 title-2 font-semibold text-fg">{unit.model}</h3>
                    <p className="mt-1 caption-5 font-medium text-fg-muted">
                      {unit.type} &middot; {unit.hp}
                    </p>
                    {unit.description && (
                      <p className="mt-2.5 body-6 text-fg-muted">{unit.description}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                    <span className="title-1 font-bold text-fg tabular-nums">
                      {formatMoney(unit.price, business.currency)}
                    </span>
                    <StorefrontActionLink
                      serviceCode="unit_purchase"
                      note={`Unit inquiry: ${unit.brand} ${unit.model} (${unit.type}, ${unit.hp})`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 button-sm font-semibold text-fg transition-colors duration-200 hover:bg-surface-muted"
                    >
                      <span>Inquire</span>
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </StorefrontActionLink>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:flex-row sm:items-center sm:p-7 dark:shadow-none">
              <div className="flex items-start gap-4">
                <span
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: accentBg, color: accentFg }}
                >
                  <Snowflake aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <h3 className="title-2 font-semibold text-fg">Need a new inverter or replacement unit?</h3>
                  <p className="mt-1 body-6 text-fg-muted">
                    Ask {business.name} for current unit availability, horsepower sizing recommendations, and supply + installation package quotes.
                  </p>
                </div>
              </div>
              <StorefrontActionLink
                serviceCode="unit_purchase"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 button-sm font-semibold shadow-sm transition-opacity duration-200 hover:opacity-90"
                style={{ backgroundColor: heroBg, color: heroFg }}
              >
                <span>Ask for unit quote</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </StorefrontActionLink>
            </div>
          )}
                </section>
              </div>
            );
          }

          if (block.type === "coverage_areas") {
            return (
              <div key={block.id} className="mx-auto w-full max-w-6xl px-4 md:px-6">
                {/* About & Coverage Areas */}
                <section id="coverage" className="scroll-mt-28 grid gap-6 lg:grid-cols-12">
          {business.about && (
            <div
              id="about"
              aria-label="About"
              className="scroll-mt-28 flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-7 lg:col-span-5 dark:shadow-none"
            >
              <div>
                <p className="caption-3 text-accent-strong">Our shop</p>
                <h2 className="mt-1 title-1 text-fg">About {business.name}</h2>
                <p className="mt-3 max-w-prose body-3 whitespace-pre-line text-fg-muted">{business.about}</p>
              </div>
              {business.business_hours && (
                <div className="flex items-center gap-2 border-t border-border pt-4 caption-5 font-medium text-fg">
                  <Clock aria-hidden="true" className="size-4 text-accent-strong" />
                  <span>{business.business_hours}</span>
                </div>
              )}
            </div>
          )}

          <div
            id="coverage"
            aria-label="Coverage areas"
            className={`scroll-mt-28 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-7 dark:shadow-none ${
              business.about ? "lg:col-span-7" : "lg:col-span-12"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex size-9 items-center justify-center rounded-lg"
                  style={{ backgroundColor: accentBg, color: accentFg }}
                >
                  <MapPin aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <h2 className="title-1 text-fg">Service Coverage &amp; Location</h2>
                  {locationParts.length > 0 && (
                    <p className="caption-5 text-fg-muted">{locationParts.join(", ")}</p>
                  )}
                </div>
              </div>
              {business.phone && (
                <a
                  href={`tel:${business.phone}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-3 py-1.5 caption-5 font-semibold text-fg hover:border-border-strong"
                >
                  <Phone aria-hidden="true" className="size-3.5 text-accent-strong" />
                  <span>{business.phone}</span>
                </a>
              )}
            </div>

            {business.coverage_areas.length > 0 ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {business.coverage_areas.map((area) => (
                  <div key={area.city} className="rounded-xl border border-border bg-surface-muted p-4">
                    <div className="flex items-center gap-2">
                      <MapPin aria-hidden="true" className="size-4 text-accent-strong" />
                      <h3 className="title-4 font-semibold text-fg">{area.city}</h3>
                    </div>
                    {area.barangays.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {area.barangays.map((brgy) => (
                          <span
                            key={brgy}
                            className="inline-flex rounded-md border border-border bg-surface px-2.5 py-0.5 caption-5 text-fg-muted"
                          >
                            {brgy}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 caption-5 text-fg-muted">City-wide home &amp; office dispatch</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 body-6 text-fg-muted">
                Contact {business.name} using the inquiry form below to confirm same-day or scheduled technician availability in your barangay.
              </p>
            )}
          </div>
                </section>
              </div>
            );
          }

          if (block.type === "inquiry_form") {
            return (
              <div key={block.id} className="mx-auto w-full max-w-6xl px-4 md:px-6">
                {/* Booking & Inquiry Conversion Section */}
                <section id="inquire" aria-label="Book a service" className="scroll-mt-28 grid gap-6 lg:grid-cols-12">
          <aside className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6 shadow-sm lg:col-span-4 dark:shadow-none">
            <div className="flex items-center gap-3 rounded-xl p-4" style={{ backgroundColor: heroBg, color: heroFg }}>
              <ShopBadge
                logoUrl={logoUrl}
                initials={initials}
                businessName={business.name}
                heroBg="#FFFFFF"
                heroFg={heroBg}
              />
              <div className="min-w-0">
                <p className="caption-5 opacity-85">Direct shop booking</p>
                <p className="truncate title-3 font-bold">{business.name}</p>
              </div>
            </div>

            <div>
              <h2 className="title-3 font-semibold text-fg">What happens next</h2>
              <ol className="mt-3 flex flex-col gap-3">
                <li className="flex items-start gap-3 body-6 text-fg-muted">
                  <span
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-full caption-5 font-bold"
                    style={{ backgroundColor: accentBg, color: accentFg }}
                  >
                    1
                  </span>
                  <span>Send your preferred schedule, location, and AC unit notes.</span>
                </li>
                <li className="flex items-start gap-3 body-6 text-fg-muted">
                  <span
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-full caption-5 font-bold"
                    style={{ backgroundColor: accentBg, color: accentFg }}
                  >
                    2
                  </span>
                  <span>{business.name} reviews technician availability and confirms your quote.</span>
                </li>
                <li className="flex items-start gap-3 body-6 text-fg-muted">
                  <span
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-full caption-5 font-bold"
                    style={{ backgroundColor: accentBg, color: accentFg }}
                  >
                    3
                  </span>
                  <span>Completed work is logged with your unit&apos;s next PMS reminder.</span>
                </li>
              </ol>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-border pt-4 caption-5 text-fg-muted">
              {business.phone && (
                <a href={`tel:${business.phone}`} className="inline-flex items-center gap-2 font-medium text-fg hover:text-accent-strong">
                  <Phone aria-hidden="true" className="size-4 text-accent-strong" />
                  <span>{business.phone}</span>
                </a>
              )}
              {business.email && (
                <a href={`mailto:${business.email}`} className="inline-flex items-center gap-2 font-medium text-fg hover:text-accent-strong">
                  <Mail aria-hidden="true" className="size-4 text-accent-strong" />
                  <span className="truncate">{business.email}</span>
                </a>
              )}
              {business.business_hours && (
                <span className="inline-flex items-center gap-2">
                  <Clock aria-hidden="true" className="size-4 text-accent-strong" />
                  <span>{business.business_hours}</span>
                </span>
              )}
            </div>
          </aside>

          <div className="lg:col-span-8">
            <PublicInquiryForm
              slug={business.slug}
              businessName={business.name}
              timeZone={business.timezone}
              ctaBg={heroBg}
              ctaFg={heroFg}
            />
          </div>
                </section>
              </div>
            );
          }

          return null;
        })}
      </main>

      <footer className="border-t border-border bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 body-6 text-fg-muted md:px-6">
          <div className="flex items-center gap-2.5">
            <ShopBadge
              logoUrl={logoUrl}
              initials={initials}
              businessName={business.name}
              heroBg={heroBg}
              heroFg={heroFg}
              sizeClass="size-8"
            />
            <div className="flex flex-col">
              <span className="font-semibold text-fg">{business.name}</span>
              {cityLabel && <span className="caption-5 text-fg-muted">{cityLabel}</span>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#services" className="hover:text-fg">Services</a>
            <a href="#units" className="hover:text-fg">AC Units</a>
            <a href="#coverage" className="hover:text-fg">Coverage</a>
            <a href={`${appConfig.marketingUrl}/privacy`} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
              Privacy
            </a>
            <a href={appConfig.marketingUrl} className="inline-flex items-center gap-2 font-medium text-accent-strong hover:underline">
              <BrandMarkIcon className="size-5 shrink-0" />
              <span>Powered by ATech Aircon</span>
            </a>
          </div>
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
