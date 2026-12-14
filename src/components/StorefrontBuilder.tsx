"use client";

import {
  ArrowDown,
  ArrowUp,
  Columns2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  HelpCircle,
  LayoutTemplate,
  Loader2,
  Lock,
  Megaphone,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Type,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  type PreviewCoverageArea,
  type PreviewViewport,
  StorefrontLivePreview,
} from "@/components/StorefrontLivePreview";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import type { AcCatalogItem, ServiceRateItem } from "@/lib/api";
import { isValidHexColor, pickReadableForeground } from "@/lib/color";
import {
  BLOCK_DEFINITIONS,
  type BlockTone,
  createStorefrontBlock,
  CTA_TARGET_OPTIONS,
  getBlockDefinition,
  isBuiltInBlock,
  reorderBlocks,
  type StorefrontBlock,
  type StorefrontBlockData,
  type StorefrontBlockType,
} from "@/lib/storefront-blocks";

export interface StorefrontBuilderProps {
  enabled: boolean;
  blocks: StorefrontBlock[];
  onChange: (next: StorefrontBlock[]) => void;
  onReset: () => void;
  onSave: () => void;
  saving: boolean;
  hasUnsavedChanges?: boolean;
  businessName: string;
  tagline: string;
  about?: string;
  businessHours?: string;
  logoUrl?: string | null;
  primaryColor: string;
  accentColor: string;
  currency?: string;
  rates?: ServiceRateItem[];
  catalog?: AcCatalogItem[];
  coverage?: PreviewCoverageArea[];
  ratesCount: number;
  catalogCount: number;
  coverageCount: number;
  storefrontUrl: string;
}

type BuilderViewMode = "split" | "editor" | "preview";

const TONE_OPTIONS: { value: BlockTone; label: string }[] = [
  { value: "primary", label: "Brand Primary" },
  { value: "accent", label: "Accent Highlight" },
  { value: "surface", label: "Clean Card" },
];

function blockIcon(type: StorefrontBlockType) {
  switch (type) {
    case "promo_banner":
      return Megaphone;
    case "rich_text":
      return Type;
    case "faq":
      return HelpCircle;
    case "cta_callout":
      return Sparkles;
    default:
      return LayoutTemplate;
  }
}

export function StorefrontBuilder({
  enabled,
  blocks,
  onChange,
  onReset,
  onSave,
  saving,
  hasUnsavedChanges = false,
  businessName,
  tagline,
  about = "",
  businessHours = "",
  logoUrl = null,
  primaryColor,
  accentColor,
  currency = "PHP",
  rates = [],
  catalog = [],
  coverage = [],
  ratesCount,
  catalogCount,
  coverageCount,
  storefrontUrl,
}: StorefrontBuilderProps) {
  const [selectedId, setSelectedId] = useState<string>(blocks[0]?.id ?? "");
  const [viewMode, setViewMode] = useState<BuilderViewMode>("split");
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragPaletteType, setDragPaletteType] = useState<StorefrontBlockType | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const blockSeqRef = useRef(blocks.length + 1);

  const heroBg = isValidHexColor(primaryColor) ? primaryColor : "#0F294A";
  const heroFg = pickReadableForeground(heroBg);
  const accentBg = isValidHexColor(accentColor) ? accentColor : "#0369A1";
  const accentFg = pickReadableForeground(accentBg);

  const selectedBlock = blocks.find((b) => b.id === selectedId) ?? blocks[0] ?? null;

  function updateBlock(id: string, patch: Partial<StorefrontBlock>) {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function updateBlockData(id: string, dataPatch: Partial<StorefrontBlockData>) {
    onChange(
      blocks.map((b) => (b.id === id ? { ...b, data: { ...b.data, ...dataPatch } } : b)),
    );
  }

  function addBlock(type: StorefrontBlockType, insertAt?: number) {
    if (isBuiltInBlock(type)) {
      const existing = blocks.find((b) => b.type === type);
      if (existing) {
        setSelectedId(existing.id);
        return;
      }
    }
    if (blocks.length >= 30) return;
    const seq = blockSeqRef.current++;
    const created = createStorefrontBlock(type, `${seq}`);
    const next = [...blocks];
    if (typeof insertAt === "number" && insertAt >= 0 && insertAt <= next.length) {
      next.splice(insertAt, 0, created);
    } else {
      next.push(created);
    }
    onChange(next);
    setSelectedId(created.id);
  }

  function duplicateBlock(index: number) {
    const source = blocks[index];
    if (!source || isBuiltInBlock(source.type) || blocks.length >= 30) return;
    const seq = blockSeqRef.current++;
    const copy: StorefrontBlock = {
      ...source,
      id: `blk-${source.type.replace(/_/g, "-")}-${seq}`,
      data: {
        ...source.data,
        items: source.data.items ? source.data.items.map((item) => ({ ...item })) : undefined,
      },
    };
    const next = [...blocks];
    next.splice(index + 1, 0, copy);
    onChange(next);
    setSelectedId(copy.id);
  }

  function removeBlock(index: number) {
    const target = blocks[index];
    if (!target) return;
    const next = blocks.filter((_, idx) => idx !== index);
    onChange(next);
    if (selectedId === target.id) {
      setSelectedId(next[Math.min(index, next.length - 1)]?.id ?? "");
    }
  }

  function moveBlock(fromIndex: number, toIndex: number) {
    onChange(reorderBlocks(blocks, fromIndex, toIndex));
  }

  function handleDropOnIndex(targetIndex: number) {
    if (dragPaletteType) {
      addBlock(dragPaletteType, targetIndex);
    } else if (dragIndex !== null && dragIndex !== targetIndex) {
      moveBlock(dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDragPaletteType(null);
    setDropTargetIndex(null);
  }

  function clearDragState() {
    setDragIndex(null);
    setDragPaletteType(null);
    setDropTargetIndex(null);
  }

  if (!enabled) {
    return (
      <section className="flex flex-col gap-6 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
              <Lock aria-hidden="true" className="size-5 text-sky-300" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="title-2 text-fg">Drag &amp; Drop Storefront Builder</h2>
                <span className="inline-flex rounded-md bg-surface-muted px-2 py-0.5 text-xs font-semibold text-accent-strong">
                  Studio &amp; Enterprise Tier
                </span>
              </div>
              <p className="mt-1 max-w-2xl body-3 text-fg-muted">
                Upgrade your shop plan to <strong className="text-fg">Studio</strong> or{" "}
                <strong className="text-fg">Enterprise</strong> to unlock the WordPress-style visual page builder.
                Drag and drop storefront sections into any order, hide unused sections, and add custom Promo Banners,
                Story blocks, FAQ accordions, and Call-to-Action strips.
              </p>
            </div>
          </div>
          <a
            href={storefrontUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("secondary", "sm")}
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            <span>View Live Storefront</span>
          </a>
        </div>

        <div className="rounded-xl border border-dashed border-border-strong bg-surface-muted/60 p-4">
          <p className="caption-5 font-semibold tracking-wider text-fg-muted uppercase">
            Current Default Section Order
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {blocks.map((block, idx) => {
              const def = getBlockDefinition(block.type);
              return (
                <div
                  key={block.id}
                  className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-fg"
                >
                  <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-surface-muted text-xs font-semibold text-fg-muted">
                    {idx + 1}
                  </span>
                  <span className="truncate font-medium">{def.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <StorefrontLivePreview
          blocks={blocks}
          selectedBlockId={null}
          viewport="desktop"
          businessName={businessName}
          tagline={tagline}
          about={about}
          businessHours={businessHours}
          logoUrl={logoUrl}
          primaryColor={primaryColor}
          accentColor={accentColor}
          currency={currency}
          rates={rates}
          catalog={catalog}
          coverage={coverage}
        />
      </section>
    );
  }

  const customDefs = BLOCK_DEFINITIONS.filter((d) => d.category === "custom");
  const builtInDefs = BLOCK_DEFINITIONS.filter((d) => d.category === "built_in");

  return (
    <section className="flex flex-col gap-5">
      {/* Builder Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary text-on-primary">
            <LayoutTemplate aria-hidden="true" className="size-4 text-sky-300" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="title-3 text-fg">Visual Page Builder</h2>
              <span className="inline-flex rounded-md bg-surface-muted px-2 py-0.5 text-xs font-semibold text-accent-strong">
                Studio
              </span>
              {hasUnsavedChanges && (
                <span className="inline-flex rounded-md bg-warning/15 px-2 py-0.5 text-xs font-semibold text-warning">
                  Unsaved changes
                </span>
              )}
            </div>
            <p className="caption-5 text-fg-muted">
              Drag blocks to reorder, click any section in the live preview to edit, then publish when ready.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Switcher */}
          <div
            role="group"
            aria-label="Builder view mode"
            className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("split")}
              aria-pressed={viewMode === "split"}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                viewMode === "split" ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg"
              }`}
            >
              <Columns2 aria-hidden="true" className="size-3.5" />
              <span>Editor + Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("editor")}
              aria-pressed={viewMode === "editor"}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                viewMode === "editor" ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg"
              }`}
            >
              <LayoutTemplate aria-hidden="true" className="size-3.5" />
              <span>Blocks Only</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              aria-pressed={viewMode === "preview"}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                viewMode === "preview" ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg"
              }`}
            >
              <Eye aria-hidden="true" className="size-3.5" />
              <span>Full Preview</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onReset}
            className={buttonClasses("secondary", "sm")}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            <span>Reset Default</span>
          </button>
          <a
            href={storefrontUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("secondary", "sm")}
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            <span>Open Live URL</span>
          </a>
          <button
            type="button"
            disabled={saving}
            aria-busy={saving}
            onClick={onSave}
            className={buttonClasses("primary", "sm", "disabled:opacity-60")}
          >
            {saving ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <Save aria-hidden="true" className="size-4" />
            )}
            <span>{saving ? "Publishing..." : "Publish Layout"}</span>
          </button>
        </div>
      </div>

      {/* Live Output Preview (shown in Full Preview mode at top, or alongside Editor in Split mode below) */}
      {viewMode === "preview" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="caption-5 font-semibold tracking-wider text-fg-muted uppercase">
              Full Storefront Output Preview
            </p>
            <div role="group" aria-label="Preview viewport size" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
              {(
                [
                  { id: "desktop", label: "Desktop", Icon: Monitor },
                  { id: "tablet", label: "Tablet", Icon: Tablet },
                  { id: "mobile", label: "Mobile", Icon: Smartphone },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewport(id)}
                  aria-pressed={viewport === id}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                    viewport === id ? "bg-primary text-on-primary" : "text-fg-muted hover:text-fg"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <StorefrontLivePreview
            blocks={blocks}
            selectedBlockId={selectedBlock?.id ?? null}
            onSelectBlock={(id) => {
              setSelectedId(id);
              setViewMode("split");
            }}
            viewport={viewport}
            businessName={businessName}
            tagline={tagline}
            about={about}
            businessHours={businessHours}
            logoUrl={logoUrl}
            primaryColor={primaryColor}
            accentColor={accentColor}
            currency={currency}
            rates={rates}
            catalog={catalog}
            coverage={coverage}
          />
        </div>
      )}

      {/* 3-Pane WordPress-style Builder */}
      {viewMode !== "preview" && (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Pane: Block Library */}
        <aside className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm xl:col-span-3 dark:shadow-none">
          <div>
            <p className="caption-5 font-semibold tracking-wider text-fg-muted uppercase">Add Custom Blocks</p>
            <div className="mt-2 flex flex-col gap-2">
              {customDefs.map((def) => {
                const Icon = blockIcon(def.type);
                return (
                  <button
                    key={def.type}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      setDragPaletteType(def.type);
                      setDragIndex(null);
                      e.dataTransfer.effectAllowed = "copy";
                      e.dataTransfer.setData("text/plain", `palette:${def.type}`);
                    }}
                    onDragEnd={clearDragState}
                    onClick={() => addBlock(def.type)}
                    className="flex min-h-11 w-full cursor-grab items-start gap-2.5 rounded-lg border border-border bg-surface-muted/50 p-2.5 text-left transition-colors duration-150 hover:border-accent-strong hover:bg-surface-muted active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-on-primary">
                      <Icon aria-hidden="true" className="size-3.5 text-sky-300" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-1 text-sm font-semibold text-fg">
                        <span className="truncate">{def.label}</span>
                        <Plus aria-hidden="true" className="size-3.5 shrink-0 text-accent-strong" />
                      </span>
                      <span className="mt-0.5 block text-xs text-fg-muted">{def.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <p className="caption-5 font-semibold tracking-wider text-fg-muted uppercase">Built-in Sections</p>
            <div className="mt-2 flex flex-col gap-1.5">
              {builtInDefs.map((def) => {
                const onCanvas = blocks.some((b) => b.type === def.type);
                return (
                  <button
                    key={def.type}
                    type="button"
                    draggable={!onCanvas}
                    onDragStart={(e) => {
                      if (onCanvas) return;
                      setDragPaletteType(def.type);
                      setDragIndex(null);
                      e.dataTransfer.effectAllowed = "copy";
                      e.dataTransfer.setData("text/plain", `palette:${def.type}`);
                    }}
                    onDragEnd={clearDragState}
                    onClick={() => addBlock(def.type)}
                    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="truncate font-medium text-fg">{def.label}</span>
                    {onCanvas ? (
                      <span className="shrink-0 rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-fg-muted">
                        On page
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-strong">
                        <Plus aria-hidden="true" className="size-3.5" />
                        Add
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Center Pane: Drag-and-Drop Page Canvas */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <p className="caption-5 font-semibold tracking-wider text-fg-muted uppercase">
              Page Canvas ({blocks.filter((b) => b.visible).length} visible / {blocks.length} total)
            </p>
          </div>

          {blocks.length === 0 ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDropTargetIndex(0);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnIndex(0);
              }}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-strong bg-surface p-10 text-center"
            >
              <LayoutTemplate aria-hidden="true" className="size-7 text-fg-muted" />
              <p className="title-4 text-fg">Your canvas is empty</p>
              <p className="caption-5 text-fg-muted">
                Click or drag blocks from the library to start building your storefront.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5" role="list" aria-label="Storefront page blocks">
              {blocks.map((block, index) => {
                const def = getBlockDefinition(block.type);
                const isSelected = selectedBlock?.id === block.id;
                const isDropTarget = dropTargetIndex === index;
                const Icon = blockIcon(block.type);

                return (
                  <div
                    key={block.id}
                    role="listitem"
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(index);
                      setDragPaletteType(null);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", block.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropTargetIndex(index);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropOnIndex(index);
                    }}
                    onDragEnd={clearDragState}
                    onClick={() => setSelectedId(block.id)}
                    className={`group rounded-xl border bg-surface p-3 transition-all duration-150 ${
                      isDropTarget
                        ? "border-accent-strong ring-2 ring-ring"
                        : isSelected
                          ? "border-primary ring-2 ring-ring/50"
                          : "border-border hover:border-border-strong"
                    } ${!block.visible ? "opacity-65" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="inline-flex size-8 shrink-0 cursor-grab items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted active:cursor-grabbing"
                          title="Drag to reorder"
                        >
                          <GripVertical aria-hidden="true" className="size-4" />
                        </span>
                        <Icon aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                        <span className="truncate text-sm font-semibold text-fg">{def.label}</span>
                        {!block.visible && (
                          <span className="shrink-0 rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-fg-muted">
                            Hidden
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => moveBlock(index, index - 1)}
                          disabled={index === 0}
                          aria-label={`Move ${def.label} up`}
                          className="inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg disabled:opacity-35"
                        >
                          <ArrowUp aria-hidden="true" className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(index, index + 1)}
                          disabled={index === blocks.length - 1}
                          aria-label={`Move ${def.label} down`}
                          className="inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg disabled:opacity-35"
                        >
                          <ArrowDown aria-hidden="true" className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBlock(block.id, { visible: !block.visible })}
                          aria-label={block.visible ? `Hide ${def.label}` : `Show ${def.label}`}
                          className="inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg"
                        >
                          {block.visible ? (
                            <Eye aria-hidden="true" className="size-3.5" />
                          ) : (
                            <EyeOff aria-hidden="true" className="size-3.5" />
                          )}
                        </button>
                        {!isBuiltInBlock(block.type) && (
                          <button
                            type="button"
                            onClick={() => duplicateBlock(index)}
                            aria-label={`Duplicate ${def.label}`}
                            className="inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg"
                          >
                            <Copy aria-hidden="true" className="size-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeBlock(index)}
                          aria-label={`Remove ${def.label}`}
                          className="inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Mini Visual Block Preview */}
                    <div className="mt-2.5">
                      {block.type === "hero" && (
                        <div
                          className="rounded-lg p-3 text-xs"
                          style={{ backgroundColor: heroBg, color: heroFg }}
                        >
                          <p className="font-bold">{block.data.heading || businessName || "Your Shop Name"}</p>
                          <p className="mt-0.5 truncate opacity-85">
                            {tagline || "Trusted residential & commercial aircon servicing."}
                          </p>
                        </div>
                      )}
                      {block.type === "services" && (
                        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs text-fg-muted">
                          <span className="font-semibold text-fg">
                            {block.data.heading || "What We Handle"}
                          </span>{" "}
                          — Cleaning, Repair &amp; Freon, Installation cards
                        </div>
                      )}
                      {block.type === "service_rates" && (
                        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs text-fg-muted">
                          <span className="font-semibold text-fg">
                            {block.data.heading || "Published Service Rates"}
                          </span>{" "}
                          — {ratesCount} published {ratesCount === 1 ? "rate" : "rates"}
                        </div>
                      )}
                      {block.type === "ac_catalog" && (
                        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs text-fg-muted">
                          <span className="font-semibold text-fg">
                            {block.data.heading || "AC Unit Catalog"}
                          </span>{" "}
                          — {catalogCount} listed {catalogCount === 1 ? "unit" : "units"}
                        </div>
                      )}
                      {block.type === "coverage_areas" && (
                        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs text-fg-muted">
                          <span className="font-semibold text-fg">
                            {block.data.heading || "Service Coverage & Hours"}
                          </span>{" "}
                          — {coverageCount} coverage {coverageCount === 1 ? "city" : "cities"}
                        </div>
                      )}
                      {block.type === "inquiry_form" && (
                        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs text-fg-muted">
                          <span className="font-semibold text-fg">
                            {block.data.heading || "Book a Service / Request Quote"}
                          </span>{" "}
                          — RA 10173 compliant lead form
                        </div>
                      )}
                      {(block.type === "promo_banner" || block.type === "cta_callout") && (
                        <div
                          className="rounded-lg border border-border p-3 text-xs"
                          style={
                            block.data.tone === "primary"
                              ? { backgroundColor: heroBg, color: heroFg }
                              : block.data.tone === "accent"
                                ? { backgroundColor: accentBg, color: accentFg }
                                : undefined
                          }
                        >
                          {block.data.badge && (
                            <p className="text-[11px] font-semibold uppercase tracking-wide opacity-85">
                              {block.data.badge}
                            </p>
                          )}
                          <p className="mt-0.5 font-bold">{block.data.heading || "Custom Banner Heading"}</p>
                          {block.data.body && <p className="mt-0.5 line-clamp-2 opacity-85">{block.data.body}</p>}
                        </div>
                      )}
                      {block.type === "rich_text" && (
                        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs">
                          <p className="font-semibold text-fg">{block.data.heading || "Custom Text Block"}</p>
                          <p className="mt-0.5 line-clamp-2 text-fg-muted">
                            {block.data.body || "Add your story, warranty details, or customer guarantee."}
                          </p>
                        </div>
                      )}
                      {block.type === "faq" && (
                        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs text-fg-muted">
                          <span className="font-semibold text-fg">
                            {block.data.heading || "Frequently Asked Questions"}
                          </span>{" "}
                          — {(block.data.items ?? []).length} Q&amp;A items
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Bottom Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetIndex(blocks.length);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnIndex(blocks.length);
                }}
                className={`rounded-lg border border-dashed py-3 text-center text-xs transition-colors ${
                  dropTargetIndex === blocks.length
                    ? "border-accent-strong bg-surface text-accent-strong"
                    : "border-border text-fg-muted"
                }`}
              >
                Drop a block here to place at the bottom
              </div>
            </div>
          )}
        </div>

        {/* Right Pane: Block Inspector */}
        <aside className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm xl:col-span-4 dark:shadow-none">
          <p className="caption-5 font-semibold tracking-wider text-fg-muted uppercase">Block Settings</p>

          {!selectedBlock ? (
            <p className="body-6 text-fg-muted">Select a block on the canvas to edit its properties.</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h3 className="title-4 text-fg">{getBlockDefinition(selectedBlock.type).label}</h3>
                  <p className="caption-5 text-fg-muted">{getBlockDefinition(selectedBlock.type).description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => updateBlock(selectedBlock.id, { visible: !selectedBlock.visible })}
                  className={buttonClasses("secondary", "sm")}
                >
                  {selectedBlock.visible ? <Eye aria-hidden="true" className="size-4" /> : <EyeOff aria-hidden="true" className="size-4" />}
                  <span>{selectedBlock.visible ? "Visible" : "Hidden"}</span>
                </button>
              </div>

              {/* Heading Override / Custom Block Heading */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="block-heading" className="caption-5 font-medium text-fg">
                  {isBuiltInBlock(selectedBlock.type) ? "Custom Section Heading (optional)" : "Heading"}
                </label>
                <input
                  id="block-heading"
                  type="text"
                  maxLength={160}
                  value={selectedBlock.data.heading ?? ""}
                  onChange={(e) => updateBlockData(selectedBlock.id, { heading: e.target.value })}
                  placeholder={isBuiltInBlock(selectedBlock.type) ? "Leave blank to use default heading" : "Enter block heading"}
                  className="h-11 rounded-md border border-border-strong bg-surface px-3 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              {/* Badge / Eyebrow */}
              {(selectedBlock.type === "promo_banner" ||
                selectedBlock.type === "rich_text" ||
                selectedBlock.type === "cta_callout") && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="block-badge" className="caption-5 font-medium text-fg">
                    Badge / Eyebrow Label
                  </label>
                  <input
                    id="block-badge"
                    type="text"
                    maxLength={80}
                    value={selectedBlock.data.badge ?? ""}
                    onChange={(e) => updateBlockData(selectedBlock.id, { badge: e.target.value })}
                    placeholder="e.g. Summer Promo"
                    className="h-11 rounded-md border border-border-strong bg-surface px-3 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              )}

              {/* Body Copy */}
              {(selectedBlock.type === "promo_banner" ||
                selectedBlock.type === "rich_text" ||
                selectedBlock.type === "cta_callout") && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="block-body" className="caption-5 font-medium text-fg">
                    Body Text
                  </label>
                  <textarea
                    id="block-body"
                    rows={4}
                    maxLength={2000}
                    value={selectedBlock.data.body ?? ""}
                    onChange={(e) => updateBlockData(selectedBlock.id, { body: e.target.value })}
                    placeholder="Write supporting copy for this block..."
                    className="rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              )}

              {/* CTA & Tone for Promo Banner and CTA Callout */}
              {(selectedBlock.type === "promo_banner" || selectedBlock.type === "cta_callout") && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="block-cta-label" className="caption-5 font-medium text-fg">
                      Button Label
                    </label>
                    <input
                      id="block-cta-label"
                      type="text"
                      maxLength={60}
                      value={selectedBlock.data.cta_label ?? ""}
                      onChange={(e) => updateBlockData(selectedBlock.id, { cta_label: e.target.value })}
                      placeholder="e.g. Book Now"
                      className="h-11 rounded-md border border-border-strong bg-surface px-3 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>

                  <Combobox
                    label="Button Destination"
                    allLabel="Booking & Inquiry Form (#book-service)"
                    value={
                      CTA_TARGET_OPTIONS.find((o) => o.value === (selectedBlock.data.cta_target ?? "#book-service"))?.label ??
                      CTA_TARGET_OPTIONS[0].label
                    }
                    onChange={(selectedLabel) => {
                      const matched = CTA_TARGET_OPTIONS.find((o) => o.label === selectedLabel);
                      updateBlockData(selectedBlock.id, { cta_target: matched?.value ?? "#book-service" });
                    }}
                    options={CTA_TARGET_OPTIONS.map((o) => o.label)}
                    placeholder="Choose section anchor..."
                  />

                  <div className="flex flex-col gap-1.5">
                    <span className="caption-5 font-medium text-fg">Visual Style</span>
                    <div className="grid grid-cols-3 gap-2">
                      {TONE_OPTIONS.map((opt) => {
                        const active = (selectedBlock.data.tone ?? "primary") === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateBlockData(selectedBlock.id, { tone: opt.value })}
                            className={`min-h-11 rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? "border-primary bg-primary text-on-primary"
                                : "border-border bg-surface text-fg hover:bg-surface-muted"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* FAQ Q&A List Editor */}
              {selectedBlock.type === "faq" && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="caption-5 font-medium text-fg">Questions &amp; Answers</span>
                    <button
                      type="button"
                      onClick={() => {
                        const current = selectedBlock.data.items ?? [];
                        if (current.length >= 12) return;
                        updateBlockData(selectedBlock.id, {
                          items: [...current, { question: "", answer: "" }],
                        });
                      }}
                      className={buttonClasses("secondary", "sm")}
                    >
                      <Plus aria-hidden="true" className="size-3.5" />
                      <span>Add FAQ</span>
                    </button>
                  </div>

                  {(selectedBlock.data.items ?? []).map((item, idx) => (
                    <div key={idx} className="flex flex-col gap-2 rounded-lg border border-border bg-surface-muted/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-fg-muted">Question #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = (selectedBlock.data.items ?? []).filter((_, i) => i !== idx);
                            updateBlockData(selectedBlock.id, { items: next });
                          }}
                          aria-label={`Remove FAQ ${idx + 1}`}
                          className="inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        maxLength={200}
                        value={item.question}
                        onChange={(e) => {
                          const next = (selectedBlock.data.items ?? []).map((row, i) =>
                            i === idx ? { ...row, question: e.target.value } : row,
                          );
                          updateBlockData(selectedBlock.id, { items: next });
                        }}
                        placeholder="Question"
                        className="h-10 rounded-md border border-border-strong bg-surface px-3 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                      <textarea
                        rows={2}
                        maxLength={600}
                        value={item.answer}
                        onChange={(e) => {
                          const next = (selectedBlock.data.items ?? []).map((row, i) =>
                            i === idx ? { ...row, answer: e.target.value } : row,
                          );
                          updateBlockData(selectedBlock.id, { items: next });
                        }}
                        placeholder="Answer"
                        className="rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
      )}

      {/* Live Output Preview Panel (Split View) */}
      {viewMode === "split" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="caption-5 font-semibold tracking-wider text-fg-muted uppercase">
                Live Storefront Output Preview
              </p>
              <p className="text-xs text-fg-muted">
                Updates in real time as you drag, edit, or hide blocks. Click any section below to select it in Block Settings.
              </p>
            </div>
            <div role="group" aria-label="Preview viewport size" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
              {(
                [
                  { id: "desktop", label: "Desktop", Icon: Monitor },
                  { id: "tablet", label: "Tablet", Icon: Tablet },
                  { id: "mobile", label: "Mobile", Icon: Smartphone },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewport(id)}
                  aria-pressed={viewport === id}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                    viewport === id ? "bg-primary text-on-primary" : "text-fg-muted hover:text-fg"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <StorefrontLivePreview
            blocks={blocks}
            selectedBlockId={selectedBlock?.id ?? null}
            onSelectBlock={(id) => setSelectedId(id)}
            editable={true}
            onUpdateBlockData={(id, patch) => updateBlockData(id, patch)}
            onMoveBlock={(from, to) => moveBlock(from, to)}
            onToggleVisibility={(id) => {
              const target = blocks.find((b) => b.id === id);
              if (target) updateBlock(id, { visible: !target.visible });
            }}
            onDuplicateBlock={(idx) => duplicateBlock(idx)}
            onRemoveBlock={(idx) => removeBlock(idx)}
            onInsertBlockAt={(type, idx) => addBlock(type, idx)}
            dragPaletteType={dragPaletteType}
            onClearPaletteDrag={clearDragState}
            viewport={viewport}
            businessName={businessName}
            tagline={tagline}
            about={about}
            businessHours={businessHours}
            logoUrl={logoUrl}
            primaryColor={primaryColor}
            accentColor={accentColor}
            currency={currency}
            rates={rates}
            catalog={catalog}
            coverage={coverage}
          />
        </div>
      )}
    </section>
  );
}
