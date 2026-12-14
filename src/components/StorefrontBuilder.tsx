"use client";

import {
  ArrowDown,
  ArrowUp,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  HelpCircle,
  Layers,
  LayoutTemplate,
  Loader2,
  Lock,
  Megaphone,
  Monitor,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Type,
  Wand2,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  type PreviewCoverageArea,
  type PreviewViewport,
  StorefrontLivePreview,
} from "@/components/StorefrontLivePreview";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import {
  AI_PROMPT_IDEAS,
  AI_STYLE_PRESETS,
  type AiStorefrontResult,
  type AiStylePreset,
} from "@/lib/ai-storefront-generator";
import type { AcCatalogItem, ServiceRateItem } from "@/lib/api";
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
  aiEnabled?: boolean;
  onGenerateAi?: (prompt: string, stylePreset: AiStylePreset) => Promise<{
    ok: boolean;
    result: AiStorefrontResult | null;
    error: string | null;
  }>;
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
  phone?: string;
  email?: string;
  cityLabel?: string;
  customCss?: string;
  onCustomCssChange?: (next: string) => void;
  onApplyDesign?: (design: { primaryColor: string; accentColor: string }) => void;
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

type SidebarTab = "elements" | "edit" | "layers" | "code" | "ai";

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
    case "custom_html":
      return Code2;
    default:
      return LayoutTemplate;
  }
}

export function StorefrontBuilder({
  enabled,
  aiEnabled = false,
  onGenerateAi,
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
  phone = "",
  email = "",
  cityLabel = "",
  customCss = "",
  onCustomCssChange,
  onApplyDesign,
  logoUrl = null,
  primaryColor,
  accentColor,
  currency = "PHP",
  rates = [],
  catalog = [],
  coverage = [],
  storefrontUrl,
}: StorefrontBuilderProps) {
  const [selectedId, setSelectedId] = useState<string>(blocks[0]?.id ?? "");
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("elements");
  const [cleanPreview, setCleanPreview] = useState(false);
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  const [dragPaletteType, setDragPaletteType] = useState<StorefrontBlockType | null>(null);
  const [layerDragIndex, setLayerDragIndex] = useState<number | null>(null);
  const [jsonDraft, setJsonDraft] = useState<string>("");
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState<string>("");
  const [aiPreset, setAiPreset] = useState<AiStylePreset>("modern-hvac");
  const [aiApplyTheme, setAiApplyTheme] = useState(true);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<{
    type: "success" | "error";
    message: string;
    primaryColor?: string;
    accentColor?: string;
    designLabel?: string;
  } | null>(null);
  const blockSeqRef = useRef(blocks.length + 1);

  const selectedBlock = blocks.find((b) => b.id === selectedId) ?? blocks[0] ?? null;

  function selectBlock(id: string, focusInspector = false) {
    setSelectedId(id);
    if (focusInspector) {
      setSidebarTab("edit");
    }
  }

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
        if (!existing.visible) {
          updateBlock(existing.id, { visible: true });
        }
        selectBlock(existing.id, true);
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
    selectBlock(created.id, true);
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
    selectBlock(copy.id, true);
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
                <strong className="text-fg">Enterprise</strong> to unlock the WordPress-style live website canvas.
                Drag and drop sections directly on your storefront, edit text inline, and add custom Promo Banners,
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
          phone={phone}
          email={email}
          cityLabel={cityLabel}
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
    <section className="flex flex-col gap-4">
      {/* Top Elementor-style Builder Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-sm dark:shadow-none">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary text-on-primary">
            <LayoutTemplate aria-hidden="true" className="size-4 text-sky-300" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="title-3 text-fg">Visual Website Canvas</h2>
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
              Click any section on your website to edit text directly, or drag sections to rearrange.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Responsive Viewport Switcher */}
          <div role="group" aria-label="Preview viewport size" className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5">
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
                  viewport === id ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                <Icon aria-hidden="true" className="size-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Edit Canvas vs Clean Preview Toggle */}
          <button
            type="button"
            onClick={() => setCleanPreview((prev) => !prev)}
            aria-pressed={cleanPreview}
            className={buttonClasses("secondary", "sm")}
          >
            {cleanPreview ? <Pencil aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
            <span>{cleanPreview ? "Back to Editor" : "Clean Preview"}</span>
          </button>

          <button type="button" onClick={onReset} className={buttonClasses("secondary", "sm")}>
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

      {/* Elementor-style Split: Left Inspector/Elements Sidebar + Right Actual Website Canvas */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {!cleanPreview && (
          <aside className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-3.5 shadow-sm xl:sticky xl:top-20 xl:col-span-3 xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto dark:shadow-none">
            {/* Sidebar Mode Tabs */}
            <div role="tablist" aria-label="Builder sidebar panels" className="grid grid-cols-5 gap-1 rounded-lg bg-surface-muted p-1">
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === "elements"}
                onClick={() => setSidebarTab("elements")}
                className={`inline-flex min-h-9 items-center justify-center gap-1 rounded-md px-1 text-[11px] font-semibold transition-colors ${
                  sidebarTab === "elements" ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                <Plus aria-hidden="true" className="size-3" />
                <span>Add</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === "edit"}
                onClick={() => setSidebarTab("edit")}
                className={`inline-flex min-h-9 items-center justify-center gap-1 rounded-md px-1 text-[11px] font-semibold transition-colors ${
                  sidebarTab === "edit" ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                <SlidersHorizontal aria-hidden="true" className="size-3" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === "layers"}
                onClick={() => setSidebarTab("layers")}
                className={`inline-flex min-h-9 items-center justify-center gap-1 rounded-md px-1 text-[11px] font-semibold transition-colors ${
                  sidebarTab === "layers" ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                <Layers aria-hidden="true" className="size-3" />
                <span>Layers</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === "code"}
                onClick={() => {
                  setJsonDraft(JSON.stringify(blocks, null, 2));
                  setJsonError(null);
                  setSidebarTab("code");
                }}
                className={`inline-flex min-h-9 items-center justify-center gap-1 rounded-md px-1 text-[11px] font-semibold transition-colors ${
                  sidebarTab === "code" ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                <Code2 aria-hidden="true" className="size-3" />
                <span>Code</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === "ai"}
                onClick={() => setSidebarTab("ai")}
                className={`inline-flex min-h-9 items-center justify-center gap-1 rounded-md px-1 text-[11px] font-semibold transition-colors ${
                  sidebarTab === "ai" ? "bg-primary text-on-primary shadow-xs" : "text-accent-strong hover:text-fg"
                }`}
              >
                <Wand2 aria-hidden="true" className="size-3" />
                <span>AI</span>
              </button>
            </div>

            {/* TAB 1: ELEMENTS (Drag & Drop Block Library) */}
            {sidebarTab === "elements" && (
              <div className="flex flex-col gap-4">
                <div>
                  <p className="caption-5 font-semibold tracking-wider text-fg-muted uppercase">Add Custom Blocks</p>
                  <p className="mt-0.5 text-xs text-fg-muted">Drag onto the website or click to insert.</p>
                  <div className="mt-2.5 flex flex-col gap-2">
                    {customDefs.map((def) => {
                      const Icon = blockIcon(def.type);
                      return (
                        <button
                          key={def.type}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            setDragPaletteType(def.type);
                            e.dataTransfer.effectAllowed = "copy";
                            e.dataTransfer.setData("text/plain", `palette:${def.type}`);
                          }}
                          onDragEnd={() => setDragPaletteType(null)}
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
                      const existing = blocks.find((b) => b.type === def.type);
                      const onCanvas = Boolean(existing && existing.visible);
                      return (
                        <button
                          key={def.type}
                          type="button"
                          draggable={!onCanvas}
                          onDragStart={(e) => {
                            if (onCanvas) return;
                            setDragPaletteType(def.type);
                            e.dataTransfer.effectAllowed = "copy";
                            e.dataTransfer.setData("text/plain", `palette:${def.type}`);
                          }}
                          onDragEnd={() => setDragPaletteType(null)}
                          onClick={() => addBlock(def.type)}
                          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          <span className="truncate font-medium text-fg">{def.label}</span>
                          {onCanvas ? (
                            <span className="shrink-0 rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-fg-muted">
                              On page
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-strong">
                              <Plus aria-hidden="true" className="size-3.5" />
                              {existing ? "Show" : "Add"}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: EDIT (Block Settings Inspector) */}
            {sidebarTab === "edit" && (
              <div className="flex flex-col gap-4">
                {!selectedBlock ? (
                  <p className="body-6 text-fg-muted">Click any section on your website canvas to edit its settings.</p>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                      <div className="min-w-0">
                        <h3 className="truncate title-4 text-fg">{getBlockDefinition(selectedBlock.type).label}</h3>
                        <p className="caption-5 text-fg-muted">Section settings</p>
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
                        placeholder={isBuiltInBlock(selectedBlock.type) ? "Leave blank for default" : "Enter heading"}
                        className="h-11 rounded-md border border-border-strong bg-surface px-3 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>

                    {(selectedBlock.type === "promo_banner" ||
                      selectedBlock.type === "rich_text" ||
                      selectedBlock.type === "cta_callout") && (
                      <>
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
                            placeholder="Write supporting copy..."
                            className="rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                          />
                        </div>
                      </>
                    )}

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
                          <div className="grid grid-cols-3 gap-1.5">
                            {TONE_OPTIONS.map((opt) => {
                              const active = (selectedBlock.data.tone ?? "primary") === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => updateBlockData(selectedBlock.id, { tone: opt.value })}
                                  className={`min-h-10 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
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

                    {selectedBlock.type === "custom_html" && (
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="block-custom-html" className="caption-5 font-medium text-fg">
                            HTML Markup
                          </label>
                          <textarea
                            id="block-custom-html"
                            rows={8}
                            maxLength={8000}
                            spellCheck={false}
                            value={selectedBlock.data.html ?? ""}
                            onChange={(e) => updateBlockData(selectedBlock.id, { html: e.target.value })}
                            placeholder="<div class='custom-box'>...</div>"
                            className="rounded-lg border border-border-strong bg-slate-950 p-3 font-mono text-xs text-sky-100 focus:outline-none focus:ring-2 focus:ring-ring"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="block-custom-css" className="caption-5 font-medium text-fg">
                            Block CSS (optional)
                          </label>
                          <textarea
                            id="block-custom-css"
                            rows={6}
                            maxLength={4000}
                            spellCheck={false}
                            value={selectedBlock.data.css ?? ""}
                            onChange={(e) => updateBlockData(selectedBlock.id, { css: e.target.value })}
                            placeholder=".custom-box { padding: 1.5rem; }"
                            className="rounded-lg border border-border-strong bg-slate-950 p-3 font-mono text-xs text-emerald-200 focus:outline-none focus:ring-2 focus:ring-ring"
                          />
                        </div>
                        <p className="text-[11px] text-fg-muted">
                          Scripts and inline event handlers are stripped automatically for security.
                        </p>
                      </div>
                    )}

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
                          <div key={idx} className="flex flex-col gap-2 rounded-lg border border-border bg-surface-muted/40 p-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-fg-muted">Q#{idx + 1}</span>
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
                              className="h-9 rounded-md border border-border-strong bg-surface px-2.5 text-xs text-fg focus:outline-none focus:ring-2 focus:ring-ring"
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
                              className="rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 3: LAYERS (Compact outline including hidden sections) */}
            {sidebarTab === "layers" && (
              <div className="flex flex-col gap-2" role="list" aria-label="Storefront page blocks">
                {blocks.map((block, index) => {
                  const def = getBlockDefinition(block.type);
                  const isSelected = selectedBlock?.id === block.id;
                  return (
                    <div
                      key={block.id}
                      role="listitem"
                      draggable
                      onDragStart={(e) => {
                        setLayerDragIndex(index);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", `block:${index}`);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (layerDragIndex !== null && layerDragIndex !== index) {
                          moveBlock(layerDragIndex, index);
                        }
                        setLayerDragIndex(null);
                      }}
                      onDragEnd={() => setLayerDragIndex(null)}
                      onClick={() => selectBlock(block.id, true)}
                      className={`flex cursor-grab items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors active:cursor-grabbing ${
                        isSelected ? "border-primary bg-surface-muted" : "border-border bg-surface hover:bg-surface-muted/50"
                      } ${!block.visible ? "opacity-60" : ""}`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <GripVertical aria-hidden="true" className="size-3.5 shrink-0 text-fg-muted" />
                        <span className="truncate font-semibold text-fg">{def.label}</span>
                        {!block.visible && (
                          <span className="rounded bg-surface-muted px-1 py-0.5 text-[10px] text-fg-muted">Hidden</span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => moveBlock(index, index - 1)}
                          disabled={index === 0}
                          aria-label={`Move ${def.label} up`}
                          className="inline-flex size-6 items-center justify-center rounded text-fg-muted hover:text-fg disabled:opacity-30"
                        >
                          <ArrowUp aria-hidden="true" className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(index, index + 1)}
                          disabled={index === blocks.length - 1}
                          aria-label={`Move ${def.label} down`}
                          className="inline-flex size-6 items-center justify-center rounded text-fg-muted hover:text-fg disabled:opacity-30"
                        >
                          <ArrowDown aria-hidden="true" className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBlock(block.id, { visible: !block.visible })}
                          aria-label={block.visible ? `Hide ${def.label}` : `Show ${def.label}`}
                          className="inline-flex size-6 items-center justify-center rounded text-fg-muted hover:text-fg"
                        >
                          {block.visible ? <Eye aria-hidden="true" className="size-3" /> : <EyeOff aria-hidden="true" className="size-3" />}
                        </button>
                        {!isBuiltInBlock(block.type) && (
                          <button
                            type="button"
                            onClick={() => duplicateBlock(index)}
                            aria-label={`Duplicate ${def.label}`}
                            className="inline-flex size-6 items-center justify-center rounded text-fg-muted hover:text-fg"
                          >
                            <Copy aria-hidden="true" className="size-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeBlock(index)}
                          aria-label={`Remove ${def.label}`}
                          className="inline-flex size-6 items-center justify-center rounded text-fg-muted hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" className="size-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 4: CODE (Global Additional CSS & Layout JSON Editor) */}
            {sidebarTab === "code" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="storefront-global-css" className="caption-5 font-semibold text-fg">
                      Additional CSS
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onCustomCssChange?.(
                          `${customCss ? `${customCss}\n\n` : ""}.storefront-canvas h1, .storefront-canvas h2 {\n  letter-spacing: -0.02em;\n}`,
                        )
                      }
                      className="text-[11px] font-semibold text-accent-strong hover:underline"
                    >
                      + Insert snippet
                    </button>
                  </div>
                  <p className="text-xs text-fg-muted">
                    Applies live to your storefront canvas (<code className="text-[11px]">.storefront-canvas</code>).
                  </p>
                  <textarea
                    id="storefront-global-css"
                    rows={8}
                    maxLength={15000}
                    spellCheck={false}
                    value={customCss}
                    onChange={(e) => onCustomCssChange?.(e.target.value)}
                    placeholder={".storefront-canvas section {\n  /* Your custom styles */\n}"}
                    className="rounded-lg border border-border-strong bg-slate-950 p-3 font-mono text-xs text-emerald-200 focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div className="flex flex-col gap-1.5 border-t border-border pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="storefront-layout-json" className="caption-5 font-semibold text-fg">
                      Page Layout JSON
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const parsed = JSON.parse(jsonDraft) as unknown;
                          if (!Array.isArray(parsed)) {
                            setJsonError("Layout JSON must be an array of blocks.");
                            return;
                          }
                          onChange(parsed as StorefrontBlock[]);
                          setJsonError(null);
                        } catch {
                          setJsonError("Invalid JSON syntax. Please check brackets and quotes.");
                        }
                      }}
                      className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary hover:opacity-90"
                    >
                      Apply JSON
                    </button>
                  </div>
                  <textarea
                    id="storefront-layout-json"
                    rows={8}
                    spellCheck={false}
                    value={jsonDraft}
                    onChange={(e) => setJsonDraft(e.target.value)}
                    className="rounded-lg border border-border-strong bg-slate-950 p-3 font-mono text-xs text-sky-100 focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  {jsonError && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {jsonError}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: AI STOREFRONT BUILDER (Enterprise Tier Only) */}
            {sidebarTab === "ai" && (
              <div className="flex flex-col gap-4">
                {!aiEnabled ? (
                  <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-muted/60 p-4">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-on-primary">
                        <Lock aria-hidden="true" className="size-4 text-sky-300" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-fg">AI Storefront Builder</p>
                        <span className="inline-flex rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-accent-strong">
                          Enterprise Tier Exclusive
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-fg-muted">
                      Upgrade to the <strong className="text-fg">Enterprise</strong> plan to generate complete
                      multi-section storefronts, tailored HVAC promo banners, FAQs, and custom CSS from a plain-English
                      prompt in one click.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Wand2 aria-hidden="true" className="size-4 text-accent-strong" />
                        <span className="caption-5 font-semibold text-fg">AI Storefront Builder</span>
                      </div>
                      <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-accent-strong">
                        Enterprise
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-semibold text-fg-muted">Quick Prompt Ideas</span>
                      <div className="flex flex-wrap gap-1.5">
                        {AI_PROMPT_IDEAS.map((idea) => (
                          <button
                            key={idea.label}
                            type="button"
                            onClick={() => {
                              setAiPrompt(idea.prompt);
                              setAiPreset(idea.preset);
                              setAiFeedback(null);
                            }}
                            className="rounded-md border border-border bg-surface-muted/60 px-2 py-1 text-[11px] font-medium text-fg hover:border-accent-strong hover:text-accent-strong"
                          >
                            {idea.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="caption-5 font-medium text-fg">Style Preset</span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {AI_STYLE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setAiPreset(preset.id)}
                            className={`min-h-9 rounded-lg border px-2 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                              aiPreset === preset.id
                                ? "border-primary bg-primary text-on-primary"
                                : "border-border bg-surface text-fg hover:bg-surface-muted"
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="ai-storefront-prompt" className="caption-5 font-medium text-fg">
                        Describe your storefront
                      </label>
                      <textarea
                        id="ai-storefront-prompt"
                        rows={4}
                        maxLength={800}
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="e.g. Create a summer promo storefront with 15% off 2+ split-type units, 30-day warranty story, and inverter cleaning FAQs..."
                        className="rounded-lg border border-border-strong bg-surface p-2.5 text-xs text-fg focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>

                    <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-muted/40 px-2.5 py-2 text-xs text-fg">
                      <input
                        type="checkbox"
                        checked={aiApplyTheme}
                        onChange={(e) => setAiApplyTheme(e.target.checked)}
                        className="size-4 accent-primary"
                      />
                      <span>Also update brand colors &amp; visual design</span>
                    </label>

                    <button
                      type="button"
                      disabled={aiGenerating || aiPrompt.trim().length < 6}
                      aria-busy={aiGenerating}
                      onClick={async () => {
                        if (!onGenerateAi) return;
                        setAiFeedback(null);
                        setAiGenerating(true);
                        const res = await onGenerateAi(aiPrompt, aiPreset);
                        setAiGenerating(false);
                        if (res.ok && res.result) {
                          onChange(res.result.blocks);
                          if (aiApplyTheme) {
                            onCustomCssChange?.(res.result.customCss);
                            onApplyDesign?.({
                              primaryColor: res.result.primaryColor,
                              accentColor: res.result.accentColor,
                            });
                          }
                          setSelectedId(res.result.blocks[0]?.id ?? "");
                          setAiFeedback({
                            type: "success",
                            message: res.result.summary,
                            primaryColor: aiApplyTheme ? res.result.primaryColor : undefined,
                            accentColor: aiApplyTheme ? res.result.accentColor : undefined,
                            designLabel: aiApplyTheme ? res.result.designLabel : undefined,
                          });
                        } else {
                          setAiFeedback({
                            type: "error",
                            message: res.error ?? "Unable to generate storefront layout right now.",
                          });
                        }
                      }}
                      className={buttonClasses("primary", "sm", "w-full justify-center disabled:opacity-60")}
                    >
                      {aiGenerating ? (
                        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      ) : (
                        <Wand2 aria-hidden="true" className="size-4" />
                      )}
                      <span>{aiGenerating ? "Generating Website..." : "Generate Storefront with AI"}</span>
                    </button>

                    {aiFeedback && (
                      <div
                        role={aiFeedback.type === "error" ? "alert" : "status"}
                        className={`flex flex-col gap-2 rounded-lg border p-2.5 text-xs ${
                          aiFeedback.type === "error"
                            ? "border-destructive/40 text-destructive"
                            : "border-success/40 text-fg"
                        }`}
                      >
                        <p>{aiFeedback.message}</p>
                        {aiFeedback.primaryColor && aiFeedback.accentColor && (
                          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-[11px] text-fg-muted">
                            <span className="font-semibold text-fg">{aiFeedback.designLabel}:</span>
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="inline-block size-3.5 rounded-sm border border-border"
                                style={{ backgroundColor: aiFeedback.primaryColor }}
                              />
                              <code>{aiFeedback.primaryColor}</code>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="inline-block size-3.5 rounded-sm border border-border"
                                style={{ backgroundColor: aiFeedback.accentColor }}
                              />
                              <code>{aiFeedback.accentColor}</code>
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </aside>
        )}

        {/* RIGHT MAIN AREA: THE ACTUAL FULL-FIDELITY WEBSITE CANVAS */}
        <div className={cleanPreview ? "xl:col-span-12" : "xl:col-span-9"}>
          <StorefrontLivePreview
            blocks={blocks}
            selectedBlockId={cleanPreview ? null : selectedBlock?.id ?? null}
            onSelectBlock={cleanPreview ? undefined : (id) => selectBlock(id, true)}
            editable={!cleanPreview}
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
            onClearPaletteDrag={() => setDragPaletteType(null)}
            viewport={viewport}
            businessName={businessName}
            tagline={tagline}
            about={about}
            businessHours={businessHours}
            phone={phone}
            email={email}
            cityLabel={cityLabel}
            customCss={customCss}
            logoUrl={logoUrl}
            primaryColor={primaryColor}
            accentColor={accentColor}
            currency={currency}
            rates={rates}
            catalog={catalog}
            coverage={coverage}
          />
        </div>
      </div>
    </section>
  );
}
