"use client";

import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarCheck,
  Check,
  Clock,
  Copy,
  EyeOff,
  GripVertical,
  HelpCircle,
  Lock,
  Mail,
  MapPin,
  Megaphone,
  Phone,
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
import { sanitizeStorefrontCss } from "@/lib/storefront-sanitize";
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
  phone?: string;
  email?: string;
  cityLabel?: string;
  customCss?: string;
  logoUrl: string | null;
  primaryColor: string;
  accentColor: string;
  currency: string;
  rates: ServiceRateItem[];
  catalog: AcCatalogItem[];
  coverage: PreviewCoverageArea[];
}

const CORE_SERVICES_FULL = [
  {
    id: "cleaning",
    title: "General & Chemical Cleaning",
    image: "/images/service-cleaning.jpg",
    alt: "HVAC technician applying protective wash cover to perform split-type aircon deep cleaning",
    summary: "Indoor coil flush, blower wheel descaling, drain line clearing, and airflow check.",
    highlights: ["Protective drip bag setup", "Coil & filter sanitization", "Cooling temp check"],
  },
  {
    id: "repair",
    title: "Diagnostics, Repair & Freon",
    image: "/images/service-repair.jpg",
    alt: "HVAC technician checking refrigerant manifold gauges on an outdoor aircon condenser",
    summary: "Electrical troubleshooting, leak detection, refrigerant recharge, and compressor diagnostics.",
    highlights: ["Manifold gauge testing", "Board & sensor checks", "Preventive PMS options"],
  },
  {
    id: "installation",
    title: "Unit Installation & Relocation",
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

/** Full-fidelity actual website canvas with WordPress/Elementor-style inline editing and drag-and-drop. */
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
  phone = "",
  email = "",
  cityLabel = "",
  customCss = "",
  logoUrl,
  primaryColor,
  accentColor,
  currency,
  rates,
  catalog,
  coverage,
}: StorefrontLivePreviewProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndicator, setDropIndicator] = useState<{ index: number; position: "before" | "after" } | null>(null);
  const [inserterAfterIndex, setInserterAfterIndex] = useState<number | null>(null);

  const heroBg = isValidHexColor(primaryColor) ? primaryColor : "#0F294A";
  const heroFg = pickReadableForeground(heroBg);
  const accentBg = isValidHexColor(accentColor) ? accentColor : "#0369A1";
  const accentFg = pickReadableForeground(accentBg);
  const displayName = businessName.trim() || "Your Aircon Shop";
  const initials = businessInitials(displayName);

  const visibleEntries = blocks
    .map((block, fullIndex) => ({ block, fullIndex }))
    .filter(({ block }) => block.visible);
  const hasVisibleServices = visibleEntries.some(({ block }) => block.type === "services");
  const validPrices = rates.map((r) => Number(r.price)).filter((p) => Number.isFinite(p) && p > 0);
  const lowestRate = validPrices.length > 0 ? Math.min(...validPrices) : null;
  const barangayCount = coverage.reduce((sum, a) => sum + a.barangays.length, 0);
  const isCompact = viewport === "mobile";

  const customBlockDefs = BLOCK_DEFINITIONS.filter((d) => d.category === "custom");

  function handleDropAt(targetFullIndex: number, position: "before" | "after", e?: React.DragEvent) {
    const rawTransfer = e?.dataTransfer?.getData("text/plain") ?? "";
    const paletteFromTransfer = rawTransfer.startsWith("palette:")
      ? (rawTransfer.slice("palette:".length) as StorefrontBlockType)
      : null;
    const blockIdxFromTransfer = rawTransfer.startsWith("block:")
      ? Number.parseInt(rawTransfer.slice("block:".length), 10)
      : Number.NaN;

    const activePalette = dragPaletteType ?? paletteFromTransfer;
    const activeDragIdx = dragIndex !== null ? dragIndex : Number.isInteger(blockIdxFromTransfer) ? blockIdxFromTransfer : null;

    if (activePalette && onInsertBlockAt) {
      const insertAt = position === "after" ? targetFullIndex + 1 : targetFullIndex;
      onInsertBlockAt(activePalette, Math.max(0, Math.min(blocks.length, insertAt)));
      onClearPaletteDrag?.();
    } else if (activeDragIdx !== null && onMoveBlock) {
      let toIndex = position === "after" ? targetFullIndex + 1 : targetFullIndex;
      if (activeDragIdx < toIndex) {
        toIndex -= 1;
      }
      const clamped = Math.max(0, Math.min(blocks.length - 1, toIndex));
      if (activeDragIdx !== clamped) {
        onMoveBlock(activeDragIdx, clamped);
      }
    }
    setDragIndex(null);
    setDropIndicator(null);
  }

  function renderDropLine(label: string) {
    return (
      <div
        aria-hidden="true"
        className="mx-4 my-1.5 flex items-center gap-2"
      >
        <span className="h-1 flex-1 rounded-full bg-accent-strong" />
        <span className="rounded-full bg-accent-strong px-2.5 py-0.5 text-[10px] font-bold text-on-accent shadow-sm">
          {label}
        </span>
        <span className="h-1 flex-1 rounded-full bg-accent-strong" />
      </div>
    );
  }

  const safeGlobalCss = sanitizeStorefrontCss(customCss, 15000);

  return (
    <div
      aria-label="Live storefront output preview"
      className="overflow-hidden rounded-2xl border border-border bg-surface-muted/50 p-2 md:p-3"
    >
      <div
        className={`storefront-canvas overflow-hidden rounded-xl border border-border bg-canvas shadow-md transition-all duration-200 dark:shadow-none ${VIEWPORT_WIDTH_CLASS[viewport]}`}
      >
        {safeGlobalCss && <style dangerouslySetInnerHTML={{ __html: safeGlobalCss }} />}
        {/* Top Utility Bar (Exact Public Website Header) */}
        {!isCompact && (
          <div style={{ backgroundColor: heroBg, color: heroFg }}>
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
                  <span className="truncate">{businessHours.trim() || "Scheduling by inquiry"}</span>
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-4">
                {phone.trim() && (
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Phone aria-hidden="true" className="size-3.5" />
                    <span>{phone}</span>
                  </span>
                )}
                {email.trim() && (
                  <span className="hidden items-center gap-1.5 opacity-95 md:inline-flex">
                    <Mail aria-hidden="true" className="size-3.5" />
                    <span>{email}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Sticky Website Navigation Bar */}
        <div className="border-b border-border bg-surface/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              {logoUrl ? (
                <span className="inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt={`${displayName} logo`} className="size-full object-contain p-1" />
                </span>
              ) : (
                <span
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold tracking-tight shadow-sm"
                  style={{ backgroundColor: heroBg, color: heroFg }}
                >
                  {initials}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate title-4 font-bold text-fg">{displayName}</p>
                <p className="truncate text-[11px] text-fg-muted">
                  {editable ? "Actual Website Canvas · " : ""}
                  {viewport.charAt(0).toUpperCase() + viewport.slice(1)} View
                </p>
              </div>
            </div>

            {!isCompact && (
              <nav aria-label="Storefront preview navigation" className="hidden items-center gap-5 md:flex">
                <span className="caption-5 font-medium text-fg-muted">Services</span>
                <span className="caption-5 font-medium text-fg-muted">AC Units</span>
                <span className="caption-5 font-medium text-fg-muted">Coverage</span>
                <span className="caption-5 font-medium text-fg-muted">Book Service</span>
              </nav>
            )}

            <div className="flex shrink-0 items-center gap-2">
              <span
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold shadow-sm"
                style={{ backgroundColor: heroBg, color: heroFg }}
              >
                <CalendarCheck aria-hidden="true" className="size-3.5" />
                <span>Book a Service</span>
              </span>
            </div>
          </div>
        </div>

        {/* Actual Website Body */}
        <div className="bg-canvas">
          {visibleEntries.length === 0 ? (
            <div
              onDragOver={(e) => {
                if (!editable) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = dragPaletteType ? "copy" : "move";
                setDropIndicator({ index: 0, position: "before" });
              }}
              onDrop={(e) => {
                if (!editable) return;
                e.preventDefault();
                handleDropAt(0, "before", e);
              }}
              className="p-16 text-center text-sm text-fg-muted"
            >
              Your storefront canvas has no visible sections. Click or drag blocks from the Elements panel to build your site.
            </div>
          ) : (
            <div className="flex flex-col gap-12 pb-12">
              {visibleEntries.map(({ block, fullIndex }, visibleIdx) => {
                if (block.type === "service_rates" && hasVisibleServices) {
                  return null;
                }

                const isSelected = selectedBlockId === block.id;
                const isDraggingThis = editable && dragIndex === fullIndex;
                const showDropBefore = editable && dropIndicator?.index === fullIndex && dropIndicator.position === "before";
                const showDropAfter = editable && dropIndicator?.index === fullIndex && dropIndicator.position === "after";
                const def = getBlockDefinition(block.type);
                const prevVisibleFullIndex = visibleIdx > 0 ? visibleEntries[visibleIdx - 1].fullIndex : null;
                const nextVisibleFullIndex =
                  visibleIdx < visibleEntries.length - 1 ? visibleEntries[visibleIdx + 1].fullIndex : null;

                const wrapperClasses = `relative transition-all duration-150 ${
                  editable ? "cursor-grab active:cursor-grabbing" : onSelectBlock ? "cursor-pointer" : ""
                } ${isDraggingThis ? "opacity-45" : ""} ${
                  isSelected
                    ? "ring-2 ring-ring ring-inset"
                    : onSelectBlock
                      ? "hover:ring-1 hover:ring-accent-strong/60 hover:ring-inset"
                      : ""
                }`;

                const floatingToolbar = editable ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute top-2 right-3 z-20 flex items-center gap-0.5 rounded-lg border border-border bg-surface/95 p-1 shadow-md backdrop-blur-xs transition-opacity ${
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
                ) : null;

                const dndProps = editable
                  ? {
                      draggable: true,
                      onDragStart: (e: React.DragEvent) => {
                        const tag = (e.target as HTMLElement | null)?.tagName;
                        if (tag === "INPUT" || tag === "TEXTAREA") {
                          e.preventDefault();
                          return;
                        }
                        setDragIndex(fullIndex);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", `block:${fullIndex}`);
                      },
                      onDragOver: (e: React.DragEvent) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = dragPaletteType ? "copy" : "move";
                        const rect = e.currentTarget.getBoundingClientRect();
                        const position: "before" | "after" =
                          e.clientY < rect.top + rect.height / 2 ? "before" : "after";
                        setDropIndicator({ index: fullIndex, position });
                      },
                      onDrop: (e: React.DragEvent) => {
                        e.preventDefault();
                        const rect = e.currentTarget.getBoundingClientRect();
                        const position: "before" | "after" =
                          dropIndicator?.index === fullIndex
                            ? dropIndicator.position
                            : e.clientY < rect.top + rect.height / 2
                              ? "before"
                              : "after";
                        handleDropAt(fullIndex, position, e);
                      },
                      onDragEnd: () => {
                        setDragIndex(null);
                        setDropIndicator(null);
                      },
                    }
                  : {};

                const inlineInserter =
                  editable && inserterAfterIndex === fullIndex ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mx-auto mt-3 flex w-full max-w-6xl flex-wrap items-center gap-2 rounded-xl border border-dashed border-accent-strong bg-surface px-4 py-3 shadow-sm"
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

                const renderSectionHeading = (defaultTitle: string, textSizeClass = "heading-5 text-fg") => {
                  if (editable && isSelected && onUpdateBlockData) {
                    return (
                      <input
                        type="text"
                        aria-label={`Inline edit ${def.label} heading`}
                        value={block.data.heading ?? ""}
                        placeholder={defaultTitle}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onUpdateBlockData(block.id, { heading: e.target.value })}
                        className={`mt-1 w-full rounded-md border border-dashed border-accent-strong/70 bg-transparent px-1.5 py-0.5 focus:border-solid focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring ${textSizeClass}`}
                      />
                    );
                  }
                  return <h2 className={`mt-1 ${textSizeClass}`}>{block.data.heading || defaultTitle}</h2>;
                };

                const wrapBlock = (content: React.ReactNode) => (
                  <div key={block.id}>
                    {showDropBefore && renderDropLine("Drop above")}
                    {content}
                    {showDropAfter && renderDropLine("Drop below")}
                    {inlineInserter}
                  </div>
                );

                /* 1. REAL DAYLIGHT PHOTO-LED HERO */
                if (block.type === "hero") {
                  return wrapBlock(
                      <section
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview border-b border-border bg-surface ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <div
                          className={`mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pt-12 pb-10 md:px-6 md:py-12 ${
                            isCompact ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-12"
                          }`}
                        >
                          <div className={`flex min-w-0 flex-col items-start gap-4 ${isCompact ? "" : "lg:col-span-6"}`}>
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
                                  Services from {formatMoney(lowestRate, currency)}
                                </span>
                              )}
                            </div>

                            {renderSectionHeading(displayName, "heading-2 text-fg")}

                            <p className="max-w-xl body-lead text-fg-muted">
                              {tagline.trim() ||
                                "Reliable aircon installation, deep cleaning, preventive maintenance (PMS), and diagnostics tailored for homes and commercial spaces."}
                            </p>

                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                              <span
                                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-5 py-2.5 button-md font-semibold shadow-sm"
                                style={{ backgroundColor: heroBg, color: heroFg }}
                              >
                                <CalendarCheck aria-hidden="true" className="size-4" />
                                <span>Book a Service</span>
                                <ArrowRight aria-hidden="true" className="size-4" />
                              </span>
                              {phone.trim() && (
                                <span className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 button-md text-fg">
                                  <Phone aria-hidden="true" className="size-4 text-accent-strong" />
                                  <span>{phone}</span>
                                </span>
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
                          <div className={isCompact ? "" : "lg:col-span-6"}>
                            <div className="overflow-hidden rounded-2xl border border-border bg-surface p-2 shadow-md dark:shadow-none">
                              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src="/images/hero-ac-service.jpg"
                                  alt={`Aircon technician servicing a split-type unit for ${displayName}`}
                                  draggable={false}
                                  className="size-full object-cover select-none"
                                />
                              </div>
                              <div
                                className={`grid gap-3 border-t border-border p-4 ${
                                  isCompact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3"
                                }`}
                              >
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
                                      {coverage.length > 0
                                        ? `${coverage.length} ${coverage.length === 1 ? "city" : "cities"}${barangayCount > 0 ? ` (${barangayCount} areas)` : ""}`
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
                                    <p className="truncate caption-5 text-fg-muted">
                                      {businessHours.trim() || "By appointment"}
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
                      </section>,
                  );
                }

                /* 2. REAL SERVICES & PUBLISHED RATES SECTION */
                if (block.type === "services" || block.type === "service_rates") {
                  const defaultServicesTitle =
                    rates.length > 0 ? "Service Rates & Packages" : "Core Aircon Services";
                  return wrapBlock(
                    <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
                      <section
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview flex flex-col gap-6 rounded-2xl p-2 pt-11 ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <div className="flex flex-wrap items-end justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <p className="caption-3 text-accent-strong">What we service</p>
                            {renderSectionHeading(defaultServicesTitle)}
                          </div>
                          <span className="inline-flex items-center gap-1.5 caption-5 font-semibold text-accent-strong">
                            <span>Need an on-site estimate?</span>
                            <ArrowRight aria-hidden="true" className="size-3.5" />
                          </span>
                        </div>

                        {rates.length > 0 ? (
                          <div className={`grid gap-5 ${isCompact ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                            {rates.map((rate) => (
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
                                      {formatMoney(Number(rate.price) || 0, currency)}
                                    </span>
                                    {rate.unit && <span className="caption-5 text-fg-muted">/ {rate.unit}</span>}
                                  </div>
                                  <span
                                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-2 button-sm font-semibold"
                                    style={{ backgroundColor: heroBg, color: heroFg }}
                                  >
                                    <span>Book</span>
                                    <ArrowRight aria-hidden="true" className="size-3.5" />
                                  </span>
                                </div>
                              </article>
                            ))}
                          </div>
                        ) : (
                          <div className={`grid gap-6 ${isCompact ? "grid-cols-1" : "md:grid-cols-3"}`}>
                            {CORE_SERVICES_FULL.map((svc) => (
                              <article
                                key={svc.id}
                                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm dark:shadow-none"
                              >
                                <div className="relative aspect-[16/10] bg-surface-muted">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={svc.image}
                                    alt={svc.alt}
                                    draggable={false}
                                    className="size-full object-cover select-none"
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
                                  <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 button-sm font-semibold text-fg">
                                    <span>Request quote</span>
                                    <ArrowRight aria-hidden="true" className="size-4" />
                                  </span>
                                </div>
                              </article>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>,
                  );
                }

                /* 3. REAL AC UNIT CATALOG SECTION */
                if (block.type === "ac_catalog") {
                  return wrapBlock(
                    <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
                      <section
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview flex flex-col gap-6 rounded-2xl p-2 pt-11 ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <div className="flex flex-wrap items-end justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <p className="caption-3 text-accent-strong">Equipment supply</p>
                            {renderSectionHeading("Aircon Units for Sale")}
                          </div>
                          {catalog.length > 0 && (
                            <span className="caption-5 text-fg-muted">
                              {catalog.length} {catalog.length === 1 ? "model" : "models"} available
                            </span>
                          )}
                        </div>
                        {catalog.length > 0 ? (
                          <div className={`grid gap-5 ${isCompact ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                            {catalog.map((unit) => (
                              <article
                                key={unit.id}
                                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-sm dark:shadow-none"
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="caption-5 font-semibold uppercase tracking-wide text-accent-strong">
                                      {unit.brand}
                                    </span>
                                    {unit.inverter && (
                                      <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-success">
                                        Inverter
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="mt-1 title-2 font-semibold text-fg">{unit.model}</h3>
                                  <p className="mt-1 caption-5 text-fg-muted">
                                    {unit.type} · {unit.hp}
                                  </p>
                                  {unit.description && (
                                    <p className="mt-2 body-6 text-fg-muted">{unit.description}</p>
                                  )}
                                </div>
                                <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                                  <span className="title-1 font-bold text-fg tabular-nums">
                                    {formatMoney(Number(unit.price) || 0, currency)}
                                  </span>
                                  <span
                                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-2 button-sm font-semibold"
                                    style={{ backgroundColor: heroBg, color: heroFg }}
                                  >
                                    <span>Inquire</span>
                                    <ArrowRight aria-hidden="true" className="size-3.5" />
                                  </span>
                                </div>
                              </article>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-6 sm:flex-row sm:items-center">
                            <div>
                              <h3 className="title-3 font-semibold text-fg">Need a new aircon unit?</h3>
                              <p className="mt-1 body-6 text-fg-muted">
                                Ask {displayName} for current unit availability, inverter recommendations, and installation bundles.
                              </p>
                            </div>
                            <span
                              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-4 py-2 button-sm font-semibold"
                              style={{ backgroundColor: heroBg, color: heroFg }}
                            >
                              <span>Request unit quote</span>
                              <ArrowRight aria-hidden="true" className="size-4" />
                            </span>
                          </div>
                        )}
                      </section>
                    </div>,
                  );
                }

                /* 4. REAL ABOUT & COVERAGE AREAS SECTION */
                if (block.type === "coverage_areas") {
                  return wrapBlock(
                    <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
                      <section
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview grid gap-6 rounded-2xl p-2 pt-11 ${
                          isCompact ? "grid-cols-1" : "lg:grid-cols-12"
                        } ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <div
                          className={`flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-sm dark:shadow-none ${
                            isCompact ? "" : "lg:col-span-5"
                          }`}
                        >
                          <div>
                            <p className="caption-3 text-accent-strong">Our shop</p>
                            {renderSectionHeading(`About ${displayName}`, "title-1 text-fg")}
                            <p className="mt-3 max-w-prose body-3 whitespace-pre-line text-fg-muted">
                              {about.trim() ||
                                "Share your team experience, service standards, and workmanship guarantee in General & Catalog."}
                            </p>
                          </div>
                          {businessHours.trim() && (
                            <div className="flex items-center gap-2 border-t border-border pt-4 caption-5 font-medium text-fg">
                              <Clock aria-hidden="true" className="size-4 text-accent-strong" />
                              <span>{businessHours}</span>
                            </div>
                          )}
                        </div>

                        <div
                          className={`rounded-2xl border border-border bg-surface p-6 shadow-sm dark:shadow-none ${
                            isCompact ? "" : "lg:col-span-7"
                          }`}
                        >
                          <p className="caption-3 text-accent-strong">Where we dispatch</p>
                          <h3 className="mt-1 title-1 text-fg">Service Coverage Areas</h3>
                          {coverage.length > 0 ? (
                            <div className="mt-4 flex flex-col gap-3">
                              {coverage.map((area, i) => (
                                <div key={`${area.city}-${i}`} className="rounded-xl border border-border bg-surface-muted/50 p-3.5">
                                  <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                                    <MapPin aria-hidden="true" className="size-4 text-accent-strong" />
                                    <span>{area.city}</span>
                                  </p>
                                  {area.barangays.length > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                      {area.barangays.map((brgy) => (
                                        <span
                                          key={brgy}
                                          className="rounded-md border border-border bg-surface px-2 py-0.5 text-xs text-fg-muted"
                                        >
                                          {brgy}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-4 body-6 text-fg-muted">
                              Contact {displayName} using the inquiry form below to confirm same-day or scheduled technician availability in your barangay.
                            </p>
                          )}
                        </div>
                      </section>
                    </div>,
                  );
                }

                /* 5. REAL BOOKING & INQUIRY SECTION */
                if (block.type === "inquiry_form") {
                  return wrapBlock(
                    <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
                      <section
                        {...dndProps}
                        onClick={() => onSelectBlock?.(block.id)}
                        className={`group/preview grid gap-6 rounded-2xl p-2 pt-11 ${
                          isCompact ? "grid-cols-1" : "lg:grid-cols-12"
                        } ${wrapperClasses}`}
                      >
                        {floatingToolbar}
                        <aside
                          className={`flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6 shadow-sm dark:shadow-none ${
                            isCompact ? "" : "lg:col-span-4"
                          }`}
                        >
                          <div className="flex items-center gap-3 rounded-xl p-4" style={{ backgroundColor: heroBg, color: heroFg }}>
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-sm font-bold" style={{ color: heroBg }}>
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <p className="caption-5 opacity-85">Direct shop booking</p>
                              <p className="truncate title-3 font-bold">{displayName}</p>
                            </div>
                          </div>
                          <div className="flex flex-col gap-2.5 text-sm text-fg-muted">
                            {phone.trim() && (
                              <p className="flex items-center gap-2">
                                <Phone aria-hidden="true" className="size-4 text-accent-strong" />
                                <span>{phone}</span>
                              </p>
                            )}
                            {email.trim() && (
                              <p className="flex items-center gap-2">
                                <Mail aria-hidden="true" className="size-4 text-accent-strong" />
                                <span className="truncate">{email}</span>
                              </p>
                            )}
                            <p className="flex items-center gap-2">
                              <Lock aria-hidden="true" className="size-4 text-success" />
                              <span>RA 10173 explicit opt-in protected</span>
                            </p>
                          </div>
                        </aside>

                        <div
                          className={`rounded-2xl border border-border bg-surface p-6 shadow-sm dark:shadow-none ${
                            isCompact ? "" : "lg:col-span-8"
                          }`}
                        >
                          <p className="caption-3 text-accent-strong">Schedule a visit</p>
                          {renderSectionHeading(`Book a Service with ${displayName}`, "title-1 text-fg")}
                          <div className={`mt-4 grid gap-3 ${isCompact ? "grid-cols-1" : "sm:grid-cols-2"}`}>
                            <div className="h-11 rounded-md border border-border-strong/50 bg-surface-muted/40 px-3 py-2.5 text-sm text-fg-muted">
                              Full name *
                            </div>
                            <div className="h-11 rounded-md border border-border-strong/50 bg-surface-muted/40 px-3 py-2.5 text-sm text-fg-muted">
                              Mobile number *
                            </div>
                            <div className="h-11 rounded-md border border-border-strong/50 bg-surface-muted/40 px-3 py-2.5 text-sm text-fg-muted">
                              Service type (Cleaning / Repair / Install)
                            </div>
                            <div className="h-11 rounded-md border border-border-strong/50 bg-surface-muted/40 px-3 py-2.5 text-sm text-fg-muted">
                              Preferred date
                            </div>
                          </div>
                          <div className="mt-4">
                            <span
                              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-5 py-2.5 button-md font-semibold"
                              style={{ backgroundColor: heroBg, color: heroFg }}
                            >
                              <span>Send Booking Inquiry</span>
                              <ArrowRight aria-hidden="true" className="size-4" />
                            </span>
                          </div>
                        </div>
                      </section>
                    </div>,
                  );
                }

                /* 6. CUSTOM BLOCKS (Inline editable when selected, exact CustomStorefrontBlock otherwise) */
                if (editable && isSelected && onUpdateBlockData) {
                  const tone = block.data.tone ?? (block.type === "promo_banner" ? "accent" : "primary");
                  const isSurface = tone === "surface";
                  const bg = tone === "primary" ? heroBg : tone === "accent" ? accentBg : undefined;
                  const fg = tone === "primary" ? heroFg : tone === "accent" ? accentFg : undefined;

                  if (block.type === "promo_banner" || block.type === "cta_callout") {
                    const Icon = block.type === "promo_banner" ? Megaphone : Sparkles;
                    return (
                      <div key={block.id} className="mx-auto w-full max-w-6xl px-4 md:px-6">
                        <div
                          {...dndProps}
                          onClick={() => onSelectBlock?.(block.id)}
                          className={`group/preview rounded-2xl p-2 pt-11 ${wrapperClasses}`}
                        >
                          {floatingToolbar}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className={`rounded-2xl border p-6 md:p-8 ${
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
                              className="w-full rounded-md border border-dashed border-current/40 bg-transparent px-2 py-1 heading-5 focus:outline-none"
                            />
                            <textarea
                              rows={2}
                              aria-label={`Inline edit ${def.label} body`}
                              value={block.data.body ?? ""}
                              placeholder="Write supporting offer text..."
                              onChange={(e) => onUpdateBlockData(block.id, { body: e.target.value })}
                              className="mt-2 w-full rounded-md border border-dashed border-current/35 bg-transparent px-2 py-1 body-3 opacity-90 focus:outline-none"
                            />
                            <div className="mt-4 flex items-center gap-2">
                              <input
                                type="text"
                                aria-label="Inline edit button label"
                                value={block.data.cta_label ?? ""}
                                placeholder="Button text"
                                onChange={(e) => onUpdateBlockData(block.id, { cta_label: e.target.value })}
                                className={`rounded-lg px-4 py-2.5 text-sm font-semibold focus:outline-none ${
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
                      <div key={block.id} className="mx-auto w-full max-w-6xl px-4 md:px-6">
                        <div
                          {...dndProps}
                          onClick={() => onSelectBlock?.(block.id)}
                          className={`group/preview rounded-2xl p-2 pt-11 ${wrapperClasses}`}
                        >
                          {floatingToolbar}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="rounded-2xl border border-border bg-surface p-6 md:p-8"
                          >
                            <input
                              type="text"
                              aria-label="Inline edit eyebrow"
                              value={block.data.badge ?? ""}
                              placeholder="Eyebrow label"
                              onChange={(e) => onUpdateBlockData(block.id, { badge: e.target.value })}
                              className="w-full rounded-md border border-dashed border-accent-strong/50 bg-transparent px-2 py-0.5 caption-3 text-accent-strong focus:outline-none"
                            />
                            <input
                              type="text"
                              aria-label={`Inline edit ${def.label} heading`}
                              value={block.data.heading ?? ""}
                              placeholder="Enter heading..."
                              onChange={(e) => onUpdateBlockData(block.id, { heading: e.target.value })}
                              className="mt-2 w-full rounded-md border border-dashed border-accent-strong/60 bg-transparent px-2 py-1 heading-5 text-fg focus:outline-none"
                            />
                            <textarea
                              rows={3}
                              aria-label={`Inline edit ${def.label} body`}
                              value={block.data.body ?? ""}
                              placeholder="Write your shop story or guarantee..."
                              onChange={(e) => onUpdateBlockData(block.id, { body: e.target.value })}
                              className="mt-2 w-full rounded-md border border-dashed border-border-strong bg-transparent px-2 py-1 body-3 text-fg-muted focus:outline-none"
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
                      <div key={block.id} className="mx-auto w-full max-w-6xl px-4 md:px-6">
                        <div
                          {...dndProps}
                          onClick={() => onSelectBlock?.(block.id)}
                          className={`group/preview rounded-2xl p-2 pt-11 ${wrapperClasses}`}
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
                                className="w-full rounded-md border border-dashed border-accent-strong/60 bg-transparent px-2 py-0.5 heading-5 text-fg focus:outline-none"
                              />
                            </div>
                            {items.map((item, idx) => (
                              <div key={idx} className="rounded-xl border border-border bg-surface p-4">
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
                                  className="w-full rounded-md border border-dashed border-border-strong bg-transparent px-2 py-1 font-semibold text-fg focus:outline-none"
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
                                  className="mt-1.5 w-full rounded-md border border-dashed border-border bg-transparent px-2 py-1 body-6 text-fg-muted focus:outline-none"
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

                return wrapBlock(
                  <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
                    <div
                      {...dndProps}
                      onClick={() => onSelectBlock?.(block.id)}
                      className={`group/preview rounded-2xl p-2 pt-11 ${wrapperClasses}`}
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
                  </div>,
                );
              })}

              {/* Bottom Drop Zone in Visual Editor */}
              {editable && (
                <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = dragPaletteType ? "copy" : "move";
                      setDropIndicator({ index: blocks.length, position: "before" });
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropAt(blocks.length, "before", e);
                    }}
                    className={`rounded-xl border-2 border-dashed py-5 text-center text-xs font-medium transition-colors ${
                      dropIndicator?.index === blocks.length
                        ? "border-accent-strong bg-surface text-accent-strong"
                        : "border-border text-fg-muted"
                    }`}
                  >
                    Drag &amp; drop a block here to place it at the bottom of your website
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Actual Website Footer */}
          <footer className="border-t border-border bg-surface py-6">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 caption-5 text-fg-muted md:px-6">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                  style={{ backgroundColor: heroBg, color: heroFg }}
                >
                  {initials}
                </span>
                <span className="font-semibold text-fg">{displayName}</span>
              </div>
              <span>Powered by ATech Aircon · RA 10173 Compliant</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
