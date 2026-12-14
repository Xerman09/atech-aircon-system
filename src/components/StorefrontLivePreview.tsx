"use client";

import {
  ArrowRight,
  CalendarCheck,
  Clock,
  MapPin,
  ShieldCheck,
  Snowflake,
  Wrench,
} from "lucide-react";
import { CustomStorefrontBlock } from "@/components/CustomStorefrontBlock";
import type { AcCatalogItem, ServiceRateItem } from "@/lib/api";
import { isValidHexColor, pickReadableForeground } from "@/lib/color";
import { formatMoney } from "@/lib/format";
import { getBlockDefinition, type StorefrontBlock } from "@/lib/storefront-blocks";
import { businessInitials } from "@/lib/storefront-helpers";

export type PreviewViewport = "desktop" | "tablet" | "mobile";

export interface PreviewCoverageArea {
  city: string;
  barangays: string[];
}

export interface StorefrontLivePreviewProps {
  blocks: StorefrontBlock[];
  selectedBlockId: string | null;
  onSelectBlock?: (blockId: string) => void;
  viewport: PreviewViewport;
  businessName: string;
  tagline: string;
  about: string;
  businessHours: string;
  logoUrl: string | null;
  primaryColor: string;
  accentColor: string;
  currency: string;
  rates: ServiceRateItem[];
  catalog: AcCatalogItem[];
  coverage: PreviewCoverageArea[];
}

const CORE_SERVICES_PREVIEW = [
  {
    id: "cleaning",
    title: "General & Chemical Cleaning",
    summary: "Indoor coil flush, blower wheel descaling, drain line clearing, and airflow check.",
  },
  {
    id: "repair",
    title: "Diagnostics, Repair & Freon",
    summary: "Electrical troubleshooting, leak detection, refrigerant recharge, and compressor diagnostics.",
  },
  {
    id: "installation",
    title: "Unit Installation & Relocation",
    summary: "Level wall mounting, flare connections, vacuuming, and clean commissioning.",
  },
];

const VIEWPORT_WIDTH_CLASS: Record<PreviewViewport, string> = {
  desktop: "w-full",
  tablet: "mx-auto max-w-[768px]",
  mobile: "mx-auto max-w-[390px]",
};

/** Real-time visual preview of the public storefront that updates as blocks are dragged, toggled, or edited. */
export function StorefrontLivePreview({
  blocks,
  selectedBlockId,
  onSelectBlock,
  viewport,
  businessName,
  tagline,
  about,
  businessHours,
  logoUrl,
  primaryColor,
  accentColor,
  currency,
  rates,
  catalog,
  coverage,
}: StorefrontLivePreviewProps) {
  const heroBg = isValidHexColor(primaryColor) ? primaryColor : "#0F294A";
  const heroFg = pickReadableForeground(heroBg);
  const accentBg = isValidHexColor(accentColor) ? accentColor : "#0369A1";
  const accentFg = pickReadableForeground(accentBg);
  const displayName = businessName.trim() || "Your Aircon Shop";
  const initials = businessInitials(displayName);

  const visibleBlocks = blocks.filter((b) => b.visible);
  const hasVisibleServices = visibleBlocks.some((b) => b.type === "services");
  const validPrices = rates.map((r) => Number(r.price)).filter((p) => Number.isFinite(p) && p > 0);
  const lowestRate = validPrices.length > 0 ? Math.min(...validPrices) : null;
  const isCompact = viewport === "mobile";

  return (
    <div
      aria-label="Live storefront output preview"
      className="overflow-hidden rounded-xl border border-border bg-surface-muted/60 p-3 md:p-4"
    >
      <div
        className={`overflow-hidden rounded-xl border border-border bg-canvas shadow-md transition-all duration-200 dark:shadow-none ${VIEWPORT_WIDTH_CLASS[viewport]}`}
      >
        {/* Browser Chrome Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-border bg-surface px-3 py-2 text-xs text-fg-muted">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-border-strong/50" />
            <span className="size-2.5 rounded-full bg-border-strong/50" />
            <span className="size-2.5 rounded-full bg-border-strong/50" />
          </div>
          <span className="truncate rounded-md bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-fg-muted">
            Live Output Preview · {viewport.charAt(0).toUpperCase() + viewport.slice(1)}
          </span>
          <span className="text-[11px] font-medium text-accent-strong">
            {visibleBlocks.length} {visibleBlocks.length === 1 ? "section" : "sections"}
          </span>
        </div>

        {/* Storefront Top Header Preview */}
        <div className="border-b border-border bg-surface">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {logoUrl ? (
                <span className="inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt={`${displayName} logo`} className="size-full object-contain p-0.5" />
                </span>
              ) : (
                <span
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                  style={{ backgroundColor: heroBg, color: heroFg }}
                >
                  {initials}
                </span>
              )}
              <span className="truncate text-sm font-bold text-fg">{displayName}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {!isCompact && (
                <span className="hidden text-xs font-medium text-fg-muted sm:inline">Services · Units · Book</span>
              )}
              <span
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{ backgroundColor: heroBg, color: heroFg }}
              >
                <CalendarCheck aria-hidden="true" className="size-3.5" />
                <span>Book now</span>
              </span>
            </div>
          </div>
        </div>

        {/* Live Rendered Blocks */}
        <div className="max-h-[760px] overflow-y-auto bg-canvas">
          {visibleBlocks.length === 0 ? (
            <div className="p-10 text-center text-sm text-fg-muted">
              No visible sections on your storefront. Turn on or add blocks to preview the output here.
            </div>
          ) : (
            <div className="flex flex-col gap-6 pb-8">
              {visibleBlocks.map((block) => {
                if (block.type === "service_rates" && hasVisibleServices) {
                  return null;
                }

                const isSelected = selectedBlockId === block.id;
                const def = getBlockDefinition(block.type);
                const wrapperClasses = `relative transition-all duration-150 ${
                  onSelectBlock ? "cursor-pointer" : ""
                } ${
                  isSelected
                    ? "ring-2 ring-ring ring-inset"
                    : onSelectBlock
                      ? "hover:ring-1 hover:ring-accent-strong/60 hover:ring-inset"
                      : ""
                }`;

                const sectionBadge = onSelectBlock ? (
                  <span
                    className={`pointer-events-none absolute top-2 right-2 z-10 rounded-md px-2 py-0.5 text-[10px] font-semibold shadow-sm ${
                      isSelected
                        ? "bg-primary text-on-primary"
                        : "bg-surface/90 text-fg-muted opacity-0 transition-opacity group-hover/preview:opacity-100"
                    }`}
                  >
                    {def.label}
                  </span>
                ) : null;

                if (block.type === "hero") {
                  return (
                    <div
                      key={block.id}
                      onClick={() => onSelectBlock?.(block.id)}
                      className={`group/preview border-b border-border bg-surface px-5 py-7 ${wrapperClasses}`}
                    >
                      {sectionBadge}
                      <div className={`grid items-center gap-5 ${isCompact ? "grid-cols-1" : "grid-cols-1 md:grid-cols-12"}`}>
                        <div className={isCompact ? "" : "md:col-span-7"}>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-semibold"
                              style={{ backgroundColor: accentBg, color: accentFg }}
                            >
                              <Snowflake aria-hidden="true" className="size-3" />
                              <span>Aircon Sales &amp; Servicing</span>
                            </span>
                            {lowestRate !== null && (
                              <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-fg tabular-nums">
                                From {formatMoney(lowestRate, currency)}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-3 text-2xl font-bold tracking-tight text-fg">
                            {block.data.heading || displayName}
                          </h3>
                          <p className="mt-2 text-sm text-fg-muted">
                            {tagline.trim() || "Professional aircon cleaning, diagnostics, freon charging, and unit installation."}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <span
                              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold"
                              style={{ backgroundColor: heroBg, color: heroFg }}
                            >
                              <span>Book a Service</span>
                              <ArrowRight aria-hidden="true" className="size-3.5" />
                            </span>
                            <span className="inline-flex items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-fg">
                              View Rates
                            </span>
                          </div>
                        </div>

                        <div
                          className={`rounded-xl p-4 ${isCompact ? "" : "md:col-span-5"}`}
                          style={{ backgroundColor: heroBg, color: heroFg }}
                        >
                          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                            Verified HVAC Team
                          </p>
                          <p className="mt-1 text-sm font-bold">Fast residential &amp; commercial dispatch</p>
                          <div className="mt-3 flex items-center gap-2 text-xs opacity-90">
                            <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
                            <span>RA 10173 Privacy Protected Booking</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                if (block.type === "services" || block.type === "service_rates") {
                  return (
                    <div
                      key={block.id}
                      onClick={() => onSelectBlock?.(block.id)}
                      className={`group/preview px-5 py-2 ${wrapperClasses}`}
                    >
                      {sectionBadge}
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                        What we service
                      </p>
                      <h3 className="mt-0.5 text-lg font-bold text-fg">
                        {block.data.heading || (rates.length > 0 ? "Service Rates & Packages" : "Core Aircon Services")}
                      </h3>

                      {rates.length > 0 ? (
                        <div className={`mt-3 grid gap-3 ${isCompact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                          {rates.slice(0, 6).map((rate) => (
                            <div
                              key={rate.id}
                              className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-surface p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-semibold text-fg">{rate.name}</span>
                                <span className="shrink-0 text-sm font-bold text-accent-strong tabular-nums">
                                  {formatMoney(Number(rate.price) || 0, currency)}
                                </span>
                              </div>
                              {rate.description && (
                                <p className="line-clamp-2 text-xs text-fg-muted">{rate.description}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className={`mt-3 grid gap-3 ${isCompact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3"}`}>
                          {CORE_SERVICES_PREVIEW.map((svc) => (
                            <div
                              key={svc.id}
                              className="rounded-xl border border-border bg-surface p-3.5"
                            >
                              <Wrench aria-hidden="true" className="size-4 text-accent-strong" />
                              <p className="mt-2 text-sm font-semibold text-fg">{svc.title}</p>
                              <p className="mt-1 text-xs text-fg-muted">{svc.summary}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                if (block.type === "ac_catalog") {
                  return (
                    <div
                      key={block.id}
                      onClick={() => onSelectBlock?.(block.id)}
                      className={`group/preview px-5 py-2 ${wrapperClasses}`}
                    >
                      {sectionBadge}
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                        Equipment supply
                      </p>
                      <h3 className="mt-0.5 text-lg font-bold text-fg">
                        {block.data.heading || "Aircon Units for Sale"}
                      </h3>
                      {catalog.length > 0 ? (
                        <div className={`mt-3 grid gap-3 ${isCompact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                          {catalog.slice(0, 4).map((unit) => (
                            <div
                              key={unit.id}
                              className="rounded-xl border border-border bg-surface p-3.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-fg">
                                  {unit.brand} {unit.model}
                                </span>
                                {unit.inverter && (
                                  <span className="rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-accent-strong">
                                    Inverter
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-fg-muted">
                                {unit.type} · {unit.hp}
                              </p>
                              <p className="mt-2 text-sm font-bold text-fg tabular-nums">
                                {formatMoney(Number(unit.price) || 0, currency)}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="mt-3 rounded-xl border border-dashed border-border bg-surface p-4 text-xs text-fg-muted">
                          Add AC units in the General &amp; Catalog tab to showcase your available models here.
                        </div>
                      )}
                    </div>
                  );
                }

                if (block.type === "coverage_areas") {
                  return (
                    <div
                      key={block.id}
                      onClick={() => onSelectBlock?.(block.id)}
                      className={`group/preview px-5 py-2 ${wrapperClasses}`}
                    >
                      {sectionBadge}
                      <div className={`grid gap-3 ${isCompact ? "grid-cols-1" : "grid-cols-1 md:grid-cols-12"}`}>
                        <div className={`rounded-xl border border-border bg-surface p-4 ${isCompact ? "" : "md:col-span-5"}`}>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                            Our shop
                          </p>
                          <h3 className="mt-0.5 text-base font-bold text-fg">
                            {block.data.heading || `About ${displayName}`}
                          </h3>
                          <p className="mt-1.5 line-clamp-3 text-xs text-fg-muted">
                            {about.trim() || "Share your team experience, service standards, and warranty in General & Catalog."}
                          </p>
                          {businessHours.trim() && (
                            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-fg">
                              <Clock aria-hidden="true" className="size-3.5 text-accent-strong" />
                              <span>{businessHours}</span>
                            </p>
                          )}
                        </div>
                        <div className={`rounded-xl border border-border bg-surface p-4 ${isCompact ? "" : "md:col-span-7"}`}>
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-fg">
                            <MapPin aria-hidden="true" className="size-3.5 text-accent-strong" />
                            <span>Service Coverage Areas</span>
                          </p>
                          {coverage.length > 0 ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {coverage.map((area, i) => (
                                <span
                                  key={`${area.city}-${i}`}
                                  className="rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-fg"
                                >
                                  {area.city}
                                  {area.barangays.length > 0 ? ` (${area.barangays.length})` : ""}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-fg-muted">
                              Coverage cities and barangays will appear here.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                if (block.type === "inquiry_form") {
                  return (
                    <div
                      key={block.id}
                      onClick={() => onSelectBlock?.(block.id)}
                      className={`group/preview px-5 py-2 ${wrapperClasses}`}
                    >
                      {sectionBadge}
                      <div className="rounded-xl border border-border bg-surface p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                              Online Booking
                            </p>
                            <h3 className="mt-0.5 text-base font-bold text-fg">
                              {block.data.heading || `Book a Service with ${displayName}`}
                            </h3>
                          </div>
                          <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-fg-muted">
                            RA 10173 Consent Form
                          </span>
                        </div>
                        <div className={`mt-3 grid gap-2 ${isCompact ? "grid-cols-1" : "grid-cols-2"}`}>
                          <div className="h-9 rounded-md border border-border bg-surface-muted/50 px-3 py-2 text-xs text-fg-muted">
                            Customer full name
                          </div>
                          <div className="h-9 rounded-md border border-border bg-surface-muted/50 px-3 py-2 text-xs text-fg-muted">
                            Mobile number
                          </div>
                        </div>
                        <div className="mt-3">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold"
                            style={{ backgroundColor: heroBg, color: heroFg }}
                          >
                            <span>Submit Service Inquiry</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={block.id}
                    onClick={() => onSelectBlock?.(block.id)}
                    className={`group/preview px-5 py-1 ${wrapperClasses}`}
                  >
                    {sectionBadge}
                    <CustomStorefrontBlock
                      block={block}
                      heroBg={heroBg}
                      heroFg={heroFg}
                      accentBg={accentBg}
                      accentFg={accentFg}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
