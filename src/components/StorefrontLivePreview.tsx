"use client";

import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarCheck,
  Clock,
  Copy,
  EyeOff,
  GripVertical,
  HelpCircle,
  MapPin,
  Megaphone,
  Plus,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { CustomStorefrontBlock } from "@/components/CustomStorefrontBlock";
import type { AcCatalogItem, ServiceRateItem } from "@/lib/api";
import { isValidHexColor, pickReadableForeground } from "@/lib/color";
import { formatMoney } from "@/lib/format";
import {
  BLOCK_DEFINITIONS,
  type BlockTone,
  getBlockDefinition,
  isBuiltInBlock,
  type StorefrontBlock,
  type StorefrontBlockData,
  type StorefrontBlockType,
} from "@/lib/storefront-blocks";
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
  /** Enables WordPress/Elementor-style direct inline editing, drag-and-drop, and floating section toolbars. */
  editable?: boolean;
  onUpdateBlockData?: (blockId: string, patch: Partial<StorefrontBlockData>) => void;
  onMoveBlock?: (fromIndex: number, toIndex: number) => void;
  onToggleVisibility?: (blockId: string) => void;
  onDuplicateBlock?: (index: number) => void;
  onRemoveBlock?: (index: number) => void;
  onInsertBlockAt?: (type: StorefrontBlockType, insertAt: number) => void;
  dragPaletteType?: StorefrontBlockType | null;
  onClearPaletteDrag?: () => void;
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

const TONE_PILLS: { value: BlockTone; label: string }[] = [
  { value: "primary", label: "Primary" },
  { value: "accent", label: "Accent" },
  { value: "surface", label: "Card" },
];

/** Real-time visual storefront canvas with optional WordPress-style direct inline editing and drag-and-drop. */
export function StorefrontLivePreview({
  blocks,
  selectedBlockId,
  onSelectBlock,
  editable = false,
  onUpdateBlockData,
  onMoveBlock,
  onToggleVisibility,
  onDuplicateBlock,
  onRemoveBlock,
  onInsertBlockAt,
  dragPaletteType = null,
  onClearPaletteDrag,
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
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const [inserterAfterIndex, setInserterAfterIndex] = useState<number | null>(null);

  const heroBg = isValidHexColor(primaryColor) ? primaryColor : "#0F294A";
  const heroFg = pickReadableForeground(heroBg);
  const accentBg = isValidHexColor(accentColor) ? accentColor : "#0369A1";
  const accentFg = pickReadableForeground(accentBg);
  const displayName = businessName.trim() || "Your Aircon Shop";
  const initials = businessInitials(displayName);

  // Map visible blocks along with their original index in `blocks` so drag/move/delete operate on exact indices.
  const visibleEntries = blocks
    .map((block, fullIndex) => ({ block, fullIndex }))
    .filter(({ block }) => block.visible);
  const hasVisibleServices = visibleEntries.some(({ block }) => block.type === "services");
  const validPrices = rates.map((r) => Number(r.price)).filter((p) => Number.isFinite(p) && p > 0);
  const lowestRate = validPrices.length > 0 ? Math.min(...validPrices) : null;
  const isCompact = viewport === "mobile";

  const customBlockDefs = BLOCK_DEFINITIONS.filter((d) => d.category === "custom");

  function handleDropAt(targetFullIndex: number) {
    if (dragPaletteType && onInsertBlockAt) {
      onInsertBlockAt(dragPaletteType, targetFullIndex);
      onClearPaletteDrag?.();
    } else if (dragIndex !== null && dragIndex !== targetFullIndex && onMoveBlock) {
      onMoveBlock(dragIndex, targetFullIndex);
    }
    setDragIndex(null);
    setDropTargetIndex(null);
  }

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
            {editable ? "Visual Editor · Click any text to edit or drag sections" : "Live Output Preview"} ·{" "}
            {viewport.charAt(0).toUpperCase() + viewport.slice(1)}
          </span>
          <span className="text-[11px] font-medium text-accent-strong">
            {visibleEntries.length} {visibleEntries.length === 1 ? "section" : "sections"}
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
        <div className="max-h-[820px] overflow-y-auto bg-canvas">
          {visibleEntries.length === 0 ? (
            <div
              onDragOver={(e) => {
                if (!editable) return;
                e.preventDefault();
                setDropTargetIndex(0);
              }}
              onDrop={(e) => {
                if (!editable) return;
                e.preventDefault();
                handleDropAt(0);
              }}
              className="p-10 text-center text-sm text-fg-muted"
            >
              No visible sections on your storefront. Click or drag blocks from the library to start building.
            </div>
          ) : (
            <div className="flex flex-col gap-5 pb-10">
              {visibleEntries.map(({ block, fullIndex }, visibleIdx) => {
                if (block.type === "service_rates" && hasVisibleServices) {
                  return null;
                }

                const isSelected = selectedBlockId === block.id;
                const isDropTarget = editable && dropTargetIndex === fullIndex;
                const def = getBlockDefinition(block.type);
                const prevVisibleFullIndex = visibleIdx > 0 ? visibleEntries[visibleIdx - 1].fullIndex : null;
                const nextVisibleFullIndex =
                  visibleIdx < visibleEntries.length - 1 ? visibleEntries[visibleIdx + 1].fullIndex : null;

                const wrapperClasses = `relative transition-all duration-150 ${
                  onSelectBlock ? "cursor-pointer" : ""
                } ${
                  isDropTarget
                    ? "ring-2 ring-accent-strong ring-inset bg-accent/5"
                    : isSelected
                      ? "ring-2 ring-ring ring-inset"
                      : onSelectBlock
                        ? "hover:ring-1 hover:ring-accent-strong/60 hover:ring-inset"
                        : ""
                }`;

                const floatingToolbar = editable ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute top-2 right-2 z-20 flex items-center gap-0.5 rounded-lg border border-border bg-surface/95 p-1 shadow-md backdrop-blur-xs transition-opacity ${
                      isSelected ? "opacity-100" : "opacity-0 group-hover/preview:opacity-100"
                    }`}
                  >
                    <span
                      className="inline-flex cursor-grab items-center gap-1 rounded-md bg-primary px-2 py-1 text-[11px] font-semibold text-on-primary active:cursor-grabbing"
                      title="Drag section to reorder"
                    >
                      <GripVertical aria-hidden="true" className="size-3" />
                      <span>{def.label}</span>
                    </span>
                    <button
                      type="button"
                      disabled={prevVisibleFullIndex === null}
                      onClick={() => prevVisibleFullIndex !== null && onMoveBlock?.(fullIndex, prevVisibleFullIndex)}
                      aria-label={`Move ${def.label} up in preview`}
                      title="Move up"
                      className="inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg disabled:opacity-35"
                    >
                      <ArrowUp aria-hidden="true" className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={nextVisibleFullIndex === null}
                      onClick={() => nextVisibleFullIndex !== null && onMoveBlock?.(fullIndex, nextVisibleFullIndex)}
                      aria-label={`Move ${def.label} down in preview`}
                      title="Move down"
                      className="inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg disabled:opacity-35"
                    >
                      <ArrowDown aria-hidden="true" className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setInserterAfterIndex((cur) => (cur === fullIndex ? null : fullIndex))
                      }
                      aria-label={`Add block below ${def.label}`}
                      title="Add block below"
                      className="inline-flex size-7 items-center justify-center rounded-md text-accent-strong hover:bg-surface-muted"
                    >
                      <Plus aria-hidden="true" className="size-3.5" />
                    </button>
                    {!isBuiltInBlock(block.type) && (
                      <button
                        type="button"
                        onClick={() => onDuplicateBlock?.(fullIndex)}
                        aria-label={`Duplicate ${def.label} in preview`}
                        title="Duplicate"
                        className="inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg"
                      >
                        <Copy aria-hidden="true" className="size-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleVisibility?.(block.id)}
                      aria-label={`Hide ${def.label} in preview`}
                      title="Hide section"
                      className="inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg"
                    >
                      <EyeOff aria-hidden="true" className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBlock?.(fullIndex)}
                      aria-label={`Remove ${def.label} in preview`}
                      title="Remove section"
                      className="inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-destructive"
                    >
                      <Trash2 aria-hidden="true" className="size-3.5" />
                    </button>
                  </div>
                ) : onSelectBlock ? (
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

                const dndProps = editable
                  ? {
                      draggable: true,
                      onDragStart: (e: React.DragEvent) => {
                        setDragIndex(fullIndex);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", block.id);
                      },
                      onDragOver: (e: React.DragEvent) => {
                        e.preventDefault();
                        setDropTargetIndex(fullIndex);
                      },
                      onDrop: (e: React.DragEvent) => {
                        e.preventDefault();
                        handleDropAt(fullIndex);
                      },
                      onDragEnd: () => {
                        setDragIndex(null);
                        setDropTargetIndex(null);
                      },
                    }
                  : {};

                const inlineInserter =
                  editable && inserterAfterIndex === fullIndex ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mx-5 mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-accent-strong bg-surface p-3 shadow-sm"
                    >
                      <span className="text-xs font-semibold text-fg-muted">Insert block here:</span>
                      {customBlockDefs.map((cDef) => (
                        <button
                          key={cDef.type}
                          type="button"
                          onClick={() => {
                            onInsertBlockAt?.(cDef.type, fullIndex + 1);
                            setInserterAfterIndex(null);
                          }}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-surface-muted px-2.5 py-1 text-xs font-semibold text-fg hover:border-accent-strong hover:text-accent-strong"
                        >
                          <Plus aria-hidden="true" className="size-3" />
                          <span>{cDef.label}</span>
                        </button>
                      ))}
                    </div>
                  ) : null;

                const renderSectionHeading = (defaultTitle: string, textSizeClass = "text-lg font-bold text-fg") => {
                  if (editable && isSelected && onUpdateBlockData) {
                    return (
                      <input
                        type="text"
                        aria-label={`Inline edit ${def.label} heading`}
                        value={block.data.heading ?? ""}
                        placeholder={defaultTitle}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onUpdateBlockData(block.id, { heading: e.target.value })}
                        className={`mt-0.5 w-full rounded-md border border-dashed border-accent-strong/70 bg-transparent px-1.5 py-0.5 focus:border-solid focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring ${textSizeClass}`}
                      />
                    );
                  }
                  return <h3 className={`mt-0.5 ${textSizeClass}`}>{block.data.heading || defaultTitle}</h3>;
                };

                if (block.type === "hero") {
                  return (
                    <div key={block.id}>
                      <div
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview border-b border-border bg-surface px-5 pt-11 pb-7 ${wrapperClasses}`}
                      >
                        {floatingToolbar}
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
                            <div className="mt-3">
                              {renderSectionHeading(displayName, "text-2xl font-bold tracking-tight text-fg")}
                            </div>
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
                      {inlineInserter}
                    </div>
                  );
                }

                if (block.type === "services" || block.type === "service_rates") {
                  const defaultServicesTitle =
                    rates.length > 0 ? "Service Rates & Packages" : "Core Aircon Services";
                  return (
                    <div key={block.id}>
                      <div
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview px-5 pt-10 pb-4 ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                          What we service
                        </p>
                        {renderSectionHeading(defaultServicesTitle)}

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
                              <div key={svc.id} className="rounded-xl border border-border bg-surface p-3.5">
                                <Wrench aria-hidden="true" className="size-4 text-accent-strong" />
                                <p className="mt-2 text-sm font-semibold text-fg">{svc.title}</p>
                                <p className="mt-1 text-xs text-fg-muted">{svc.summary}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      {inlineInserter}
                    </div>
                  );
                }

                if (block.type === "ac_catalog") {
                  return (
                    <div key={block.id}>
                      <div
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview px-5 pt-10 pb-4 ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                          Equipment supply
                        </p>
                        {renderSectionHeading("Aircon Units for Sale")}
                        {catalog.length > 0 ? (
                          <div className={`mt-3 grid gap-3 ${isCompact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                            {catalog.slice(0, 4).map((unit) => (
                              <div key={unit.id} className="rounded-xl border border-border bg-surface p-3.5">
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
                      {inlineInserter}
                    </div>
                  );
                }

                if (block.type === "coverage_areas") {
                  return (
                    <div key={block.id}>
                      <div
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview px-5 pt-10 pb-4 ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <div className={`grid gap-3 ${isCompact ? "grid-cols-1" : "grid-cols-1 md:grid-cols-12"}`}>
                          <div className={`rounded-xl border border-border bg-surface p-4 ${isCompact ? "" : "md:col-span-5"}`}>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                              Our shop
                            </p>
                            {renderSectionHeading(`About ${displayName}`, "text-base font-bold text-fg")}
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
                      {inlineInserter}
                    </div>
                  );
                }

                if (block.type === "inquiry_form") {
                  return (
                    <div key={block.id}>
                      <div
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview px-5 pt-10 pb-4 ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <div className="rounded-xl border border-border bg-surface p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                                Online Booking
                              </p>
                              {renderSectionHeading(`Book a Service with ${displayName}`, "text-base font-bold text-fg")}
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
                      {inlineInserter}
                    </div>
                  );
                }

                // Custom blocks (Promo Banner, CTA Callout, Rich Text, FAQ) — inline editable when selected!
                if (editable && isSelected && onUpdateBlockData) {
                  const tone = block.data.tone ?? (block.type === "promo_banner" ? "accent" : "primary");
                  const isSurface = tone === "surface";
                  const bg = tone === "primary" ? heroBg : tone === "accent" ? accentBg : undefined;
                  const fg = tone === "primary" ? heroFg : tone === "accent" ? accentFg : undefined;

                  if (block.type === "promo_banner" || block.type === "cta_callout") {
                    const Icon = block.type === "promo_banner" ? Megaphone : Sparkles;
                    return (
                      <div key={block.id}>
                        <div
                          {...dndProps}
                          onClick={() => onSelectBlock?.(block.id)}
                          className={`group/preview px-5 pt-10 pb-4 ${wrapperClasses}`}
                        >
                          {floatingToolbar}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className={`rounded-2xl border p-5 md:p-6 ${
                              isSurface ? "border-border bg-surface text-fg" : "border-transparent shadow-md"
                            }`}
                            style={!isSurface ? { backgroundColor: bg, color: fg } : undefined}
                          >
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <div className="inline-flex items-center gap-1.5">
                                <Icon aria-hidden="true" className="size-3.5" />
                                <input
                                  type="text"
                                  aria-label="Inline edit badge"
                                  value={block.data.badge ?? ""}
                                  placeholder="Badge label"
                                  onChange={(e) => onUpdateBlockData(block.id, { badge: e.target.value })}
                                  className="rounded-md border border-dashed border-current/40 bg-transparent px-2 py-0.5 text-xs font-semibold uppercase tracking-wide focus:outline-none"
                                />
                              </div>
                              <div className="inline-flex rounded-lg bg-black/15 p-0.5">
                                {TONE_PILLS.map((pill) => (
                                  <button
                                    key={pill.value}
                                    type="button"
                                    onClick={() => onUpdateBlockData(block.id, { tone: pill.value })}
                                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                      tone === pill.value ? "bg-white text-slate-900" : "opacity-80 hover:opacity-100"
                                    }`}
                                  >
                                    {pill.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <input
                              type="text"
                              aria-label={`Inline edit ${def.label} heading`}
                              value={block.data.heading ?? ""}
                              placeholder="Enter banner heading..."
                              onChange={(e) => onUpdateBlockData(block.id, { heading: e.target.value })}
                              className="w-full rounded-md border border-dashed border-current/40 bg-transparent px-2 py-1 text-xl font-bold focus:outline-none"
                            />
                            <textarea
                              rows={2}
                              aria-label={`Inline edit ${def.label} body`}
                              value={block.data.body ?? ""}
                              placeholder="Write supporting offer text..."
                              onChange={(e) => onUpdateBlockData(block.id, { body: e.target.value })}
                              className="mt-2 w-full rounded-md border border-dashed border-current/35 bg-transparent px-2 py-1 text-sm opacity-90 focus:outline-none"
                            />
                            <div className="mt-3 flex items-center gap-2">
                              <input
                                type="text"
                                aria-label="Inline edit button label"
                                value={block.data.cta_label ?? ""}
                                placeholder="Button text"
                                onChange={(e) => onUpdateBlockData(block.id, { cta_label: e.target.value })}
                                className={`rounded-lg px-3.5 py-2 text-xs font-semibold focus:outline-none ${
                                  isSurface ? "bg-primary text-on-primary" : "bg-white text-slate-900"
                                }`}
                              />
                            </div>
                          </div>
                        </div>
                        {inlineInserter}
                      </div>
                    );
                  }

                  if (block.type === "rich_text") {
                    return (
                      <div key={block.id}>
                        <div
                          {...dndProps}
                          onClick={() => onSelectBlock?.(block.id)}
                          className={`group/preview px-5 pt-10 pb-4 ${wrapperClasses}`}
                        >
                          {floatingToolbar}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="rounded-2xl border border-border bg-surface p-5"
                          >
                            <input
                              type="text"
                              aria-label="Inline edit eyebrow"
                              value={block.data.badge ?? ""}
                              placeholder="Eyebrow label"
                              onChange={(e) => onUpdateBlockData(block.id, { badge: e.target.value })}
                              className="w-full rounded-md border border-dashed border-accent-strong/50 bg-transparent px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-accent-strong focus:outline-none"
                            />
                            <input
                              type="text"
                              aria-label={`Inline edit ${def.label} heading`}
                              value={block.data.heading ?? ""}
                              placeholder="Enter heading..."
                              onChange={(e) => onUpdateBlockData(block.id, { heading: e.target.value })}
                              className="mt-2 w-full rounded-md border border-dashed border-accent-strong/60 bg-transparent px-2 py-1 text-lg font-bold text-fg focus:outline-none"
                            />
                            <textarea
                              rows={3}
                              aria-label={`Inline edit ${def.label} body`}
                              value={block.data.body ?? ""}
                              placeholder="Write your shop story or guarantee..."
                              onChange={(e) => onUpdateBlockData(block.id, { body: e.target.value })}
                              className="mt-2 w-full rounded-md border border-dashed border-border-strong bg-transparent px-2 py-1 text-sm text-fg-muted focus:outline-none"
                            />
                          </div>
                        </div>
                        {inlineInserter}
                      </div>
                    );
                  }

                  if (block.type === "faq") {
                    const items = block.data.items ?? [];
                    return (
                      <div key={block.id}>
                        <div
                          {...dndProps}
                          onClick={() => onSelectBlock?.(block.id)}
                          className={`group/preview px-5 pt-10 pb-4 ${wrapperClasses}`}
                        >
                          {floatingToolbar}
                          <div onClick={(e) => e.stopPropagation()} className="flex flex-col gap-3">
                            <div className="flex items-center gap-2">
                              <HelpCircle aria-hidden="true" className="size-5 text-accent-strong" />
                              <input
                                type="text"
                                aria-label="Inline edit FAQ heading"
                                value={block.data.heading ?? ""}
                                placeholder="Frequently Asked Questions"
                                onChange={(e) => onUpdateBlockData(block.id, { heading: e.target.value })}
                                className="w-full rounded-md border border-dashed border-accent-strong/60 bg-transparent px-2 py-0.5 text-lg font-bold text-fg focus:outline-none"
                              />
                            </div>
                            {items.map((item, idx) => (
                              <div key={idx} className="rounded-xl border border-border bg-surface p-3.5">
                                <input
                                  type="text"
                                  value={item.question}
                                  placeholder="Question"
                                  onChange={(e) => {
                                    const next = items.map((r, i) =>
                                      i === idx ? { ...r, question: e.target.value } : r,
                                    );
                                    onUpdateBlockData(block.id, { items: next });
                                  }}
                                  className="w-full rounded-md border border-dashed border-border-strong bg-transparent px-2 py-1 text-sm font-semibold text-fg focus:outline-none"
                                />
                                <textarea
                                  rows={2}
                                  value={item.answer}
                                  placeholder="Answer"
                                  onChange={(e) => {
                                    const next = items.map((r, i) =>
                                      i === idx ? { ...r, answer: e.target.value } : r,
                                    );
                                    onUpdateBlockData(block.id, { items: next });
                                  }}
                                  className="mt-1.5 w-full rounded-md border border-dashed border-border bg-transparent px-2 py-1 text-xs text-fg-muted focus:outline-none"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                        {inlineInserter}
                      </div>
                    );
                  }
                }

                return (
                  <div key={block.id}>
                    <div
                      {...dndProps}
                      onClick={() => onSelectBlock?.(block.id)}
                      className={`group/preview px-5 pt-10 pb-2 ${wrapperClasses}`}
                    >
                      {floatingToolbar}
                      <CustomStorefrontBlock
                        block={block}
                        heroBg={heroBg}
                        heroFg={heroFg}
                        accentBg={accentBg}
                        accentFg={accentFg}
                      />
                    </div>
                    {inlineInserter}
                  </div>
                );
              })}

              {/* Bottom Drop Zone in Visual Editor */}
              {editable && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropTargetIndex(blocks.length);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropAt(blocks.length);
                  }}
                  className={`mx-5 rounded-xl border border-dashed py-3 text-center text-xs transition-colors ${
                    dropTargetIndex === blocks.length
                      ? "border-accent-strong bg-surface text-accent-strong"
                      : "border-border text-fg-muted"
                  }`}
                >
                  Drop a block here to place at the bottom of your storefront
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
