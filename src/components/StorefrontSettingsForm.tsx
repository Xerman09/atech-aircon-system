"use client";

import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Lock,
  MapPin,
  Palette,
  Plus,
  Save,
  Snowflake,
  Trash2,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StorefrontBuilder } from "@/components/StorefrontBuilder";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import type { AcCatalogItem, ServiceRateItem, TenantBusiness } from "@/lib/api";
import {
  contrastRatio,
  isValidHexColor,
  pickReadableForeground,
  resolveAssetUrl,
} from "@/lib/color";
import { generateAiStorefrontAction } from "@/lib/ai-storefront-action";
import { isModuleEnabled } from "@/lib/entitlements";
import {
  DEFAULT_STOREFRONT_LAYOUT,
  resolveStorefrontLayout,
  type StorefrontBlock,
} from "@/lib/storefront-blocks";
import { businessInitials } from "@/lib/storefront-helpers";
import { updateStorefrontAction, uploadLogoAction } from "@/lib/storefront-actions";

const TIMEZONE_OPTIONS = [
  "Asia/Manila",
  "Asia/Singapore",
  "Asia/Tokyo",
  "UTC",
  "America/Los_Angeles",
  "America/New_York",
  "Europe/London",
];

const CURRENCY_OPTIONS = ["PHP", "USD", "SGD", "EUR"];
const UNIT_TYPE_OPTIONS = [
  "Split Type",
  "Window Type",
  "Floor Mounted",
  "Cassette",
  "Ducted",
  "Portable",
];

interface EditableCoverage {
  city: string;
  barangaysText: string;
}

export interface StorefrontSettingsFormProps {
  slug: string;
  storefrontUrl: string;
  initial: TenantBusiness;
}

export function StorefrontSettingsForm({
  slug,
  storefrontUrl,
  initial,
}: StorefrontSettingsFormProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  // Branding & Identity
  const [name, setName] = useState(initial.name);
  const [tagline, setTagline] = useState(initial.tagline ?? "");
  const [about, setAbout] = useState(initial.about ?? "");
  const [businessHours, setBusinessHours] = useState(initial.business_hours ?? "");
  const [primaryColor, setPrimaryColor] = useState(initial.primary_color ?? "#0F294A");
  const [accentColor, setAccentColor] = useState(initial.accent_color ?? "#0284C7");
  const [logoPath, setLogoPath] = useState(initial.logo_path);

  // Contact & Localization
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [email, setEmail] = useState(initial.email ?? "");
  const [addressLine, setAddressLine] = useState(initial.address_line ?? "");
  const [barangay, setBarangay] = useState(initial.barangay ?? "");
  const [city, setCity] = useState(initial.city ?? "");
  const [province, setProvince] = useState(initial.province ?? "");
  const [postalCode, setPostalCode] = useState(initial.postal_code ?? "");
  const [timezone, setTimezone] = useState(initial.timezone || "Asia/Manila");
  const [currency, setCurrency] = useState(initial.currency || "PHP");

  // Coverage Areas
  const [coverage, setCoverage] = useState<EditableCoverage[]>(
    initial.coverage_areas.map((a) => ({ city: a.city, barangaysText: a.barangays.join(", ") })),
  );

  // Service Rates
  const [rates, setRates] = useState<ServiceRateItem[]>(initial.service_rates);

  // AC Unit Catalog
  const [catalog, setCatalog] = useState<AcCatalogItem[]>(initial.ac_catalog);

  // Drag & Drop Storefront Builder (Studio / Enterprise) + AI Builder (Enterprise)
  const builderEnabled = isModuleEnabled(initial.modules, "storefront_builder");
  const aiBuilderEnabled = isModuleEnabled(initial.modules, "ai_storefront_builder");
  const [activeTab, setActiveTab] = useState<"general" | "builder">("general");
  const [layoutBlocks, setLayoutBlocks] = useState<StorefrontBlock[]>(() =>
    resolveStorefrontLayout(initial.storefront_layout),
  );
  const [customCss, setCustomCss] = useState<string>(initial.storefront_custom_css ?? "");
  const [layoutDirty, setLayoutDirty] = useState(false);

  // Status
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const logoUrl = resolveAssetUrl(logoPath);
  const previewPrimary = isValidHexColor(primaryColor) ? primaryColor : "#0F294A";
  const previewAccent = isValidHexColor(accentColor) ? accentColor : "#0284C7";
  const primaryFg = pickReadableForeground(previewPrimary);
  const accentFg = pickReadableForeground(previewAccent);
  const primaryRatio = isValidHexColor(primaryColor)
    ? contrastRatio(primaryColor, primaryFg).toFixed(1)
    : null;

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingLogo(true);
    const fd = new FormData();
    fd.append("logo", file);
    const res = await uploadLogoAction(slug, fd);
    setUploadingLogo(false);
    if (res.ok && res.logoPath) {
      setLogoPath(res.logoPath);
      setFeedback({ type: "success", message: "Logo updated and published to your storefront." });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error ?? "Logo upload failed." });
    }
    e.target.value = "";
  }

  async function saveStorefront(includeLayout = layoutDirty) {
    setFeedback(null);
    setFieldErrors({});
    setSaving(true);

    const cleanCoverage = coverage
      .map((c) => ({
        city: c.city.trim(),
        barangays: c.barangaysText
          .split(",")
          .map((b) => b.trim())
          .filter(Boolean),
      }))
      .filter((c) => c.city !== "");

    const payload = {
      name: name.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      address_line: addressLine.trim() || null,
      barangay: barangay.trim() || null,
      city: city.trim() || null,
      province: province.trim() || null,
      postal_code: postalCode.trim() || null,
      primary_color: primaryColor.trim() || null,
      accent_color: accentColor.trim() || null,
      timezone,
      currency,
      tagline: tagline.trim() || null,
      about: about.trim() || null,
      business_hours: businessHours.trim() || null,
      coverage_areas: cleanCoverage,
      service_rates: rates,
      ac_catalog: catalog,
      ...(includeLayout && builderEnabled
        ? {
            storefront_layout: layoutBlocks,
            storefront_custom_css: customCss.trim() || null,
          }
        : {}),
    };

    const res = await updateStorefrontAction(slug, payload);

    setSaving(false);
    if (res.ok) {
      setLayoutDirty(false);
      setFeedback({
        type: "success",
        message: includeLayout && activeTab === "builder"
          ? "Storefront page layout published."
          : "Storefront settings saved.",
      });
      startTransition(() => router.refresh());
    } else {
      setFieldErrors(res.fieldErrors);
      setFeedback({ type: "error", message: res.error ?? "Could not save storefront settings." });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await saveStorefront(layoutDirty);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {/* Mode Switcher: General Settings vs Drag & Drop Page Builder */}
      <div
        role="tablist"
        aria-label="Storefront editor sections"
        className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "general"}
          onClick={() => setActiveTab("general")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "general"
              ? "bg-primary text-on-primary shadow-sm"
              : "text-fg-muted hover:bg-surface-muted hover:text-fg"
          }`}
        >
          <Palette aria-hidden="true" className="size-4" />
          <span>General &amp; Catalog</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "builder"}
          onClick={() => setActiveTab("builder")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "builder"
              ? "bg-primary text-on-primary shadow-sm"
              : "text-fg-muted hover:bg-surface-muted hover:text-fg"
          }`}
        >
          <LayoutTemplate aria-hidden="true" className="size-4" />
          <span>Page Builder (Drag &amp; Drop)</span>
          {builderEnabled ? (
            <span
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                activeTab === "builder" ? "bg-white/15 text-white" : "bg-surface-muted text-accent-strong"
              }`}
            >
              Studio
            </span>
          ) : (
            <Lock aria-hidden="true" className="size-3.5" />
          )}
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-destructive/40 bg-surface text-destructive"
              : "border-success/40 bg-surface text-fg"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
            )}
            <span>{feedback.message}</span>
          </span>
          <Link href={storefrontUrl} className="inline-flex items-center gap-1 font-semibold text-accent-strong hover:underline">
            <span>View storefront</span>
            <ExternalLink aria-hidden="true" className="size-4" />
          </Link>
        </div>
      )}

      {activeTab === "builder" ? (
        <StorefrontBuilder
          enabled={builderEnabled}
          aiEnabled={aiBuilderEnabled}
          onGenerateAi={(prompt, stylePreset) =>
            generateAiStorefrontAction(slug, {
              prompt,
              stylePreset,
              businessName: name,
              cityLabel: [barangay, city, province].filter(Boolean).join(", "),
              tagline,
            })
          }
          blocks={layoutBlocks}
          onChange={(next) => {
            setLayoutBlocks(next);
            setLayoutDirty(true);
          }}
          onReset={() => {
            setLayoutBlocks(DEFAULT_STOREFRONT_LAYOUT.map((b) => ({ ...b, data: { ...b.data } })));
            setLayoutDirty(true);
          }}
          onSave={() => void saveStorefront(true)}
          saving={saving}
          hasUnsavedChanges={layoutDirty}
          businessName={name}
          tagline={tagline}
          about={about}
          businessHours={businessHours}
          phone={phone}
          email={email}
          cityLabel={[barangay, city, province].filter(Boolean).join(", ")}
          customCss={customCss}
          onCustomCssChange={(next) => {
            setCustomCss(next);
            setLayoutDirty(true);
          }}
          onApplyDesign={(design) => {
            setPrimaryColor(design.primaryColor);
            setAccentColor(design.accentColor);
            setLayoutDirty(true);
          }}
          logoUrl={logoUrl}
          primaryColor={primaryColor}
          accentColor={accentColor}
          currency={currency}
          rates={rates}
          catalog={catalog}
          coverage={coverage
            .map((c) => ({
              city: c.city.trim(),
              barangays: c.barangaysText
                .split(",")
                .map((b) => b.trim())
                .filter(Boolean),
            }))
            .filter((c) => c.city !== "")}
          ratesCount={rates.length}
          catalogCount={catalog.length}
          coverageCount={coverage.filter((c) => c.city.trim() !== "").length}
          storefrontUrl={storefrontUrl}
        />
      ) : (
        <>
          {/* 1. Branding & Logo */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
        <div className="flex items-center gap-2.5 border-b border-border pb-4">
          <Palette aria-hidden="true" className="size-5 text-accent-strong" />
          <h2 className="title-1 text-fg">Branding &amp; Logo</h2>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Logo Upload */}
          <div className="flex flex-col gap-3">
            <span className="title-4 text-fg">Business Logo</span>
            <div className="flex items-center gap-4">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-muted">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt={`${name} logo`} className="size-full object-contain p-1" />
                ) : (
                  <Snowflake aria-hidden="true" className="size-7 text-accent-strong" />
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={buttonClasses("secondary", "sm", "w-fit")}>
                  {uploadingLogo ? (
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                  ) : (
                    <ImagePlus aria-hidden="true" className="size-4" />
                  )}
                  <span>{uploadingLogo ? "Uploading..." : "Upload logo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingLogo}
                    onChange={handleLogoChange}
                    className="sr-only"
                  />
                </label>
                <span className="caption-5 text-fg-muted">JPEG, PNG, or WebP up to 5MB.</span>
              </div>
            </div>
          </div>

          {/* Brand Colors */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="primary-color" className="title-4 text-fg">
                Primary Brand Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick primary color"
                  value={isValidHexColor(primaryColor) ? primaryColor : "#0F294A"}
                  onChange={(e) => setPrimaryColor(e.target.value.toUpperCase())}
                  className="size-11 shrink-0 cursor-pointer rounded-lg border border-border-strong bg-surface p-1"
                />
                <input
                  id="primary-color"
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value.toUpperCase())}
                  placeholder="#0F294A"
                  className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg tabular-nums"
                />
              </div>
              {primaryRatio && (
                <span className="caption-5 text-fg-muted">
                  Auto text contrast: {primaryRatio}:1
                </span>
              )}
              {fieldErrors.primary_color && (
                <span className="caption-5 text-destructive">{fieldErrors.primary_color}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="accent-color" className="title-4 text-fg">
                Accent Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick accent color"
                  value={isValidHexColor(accentColor) ? accentColor : "#0284C7"}
                  onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                  className="size-11 shrink-0 cursor-pointer rounded-lg border border-border-strong bg-surface p-1"
                />
                <input
                  id="accent-color"
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                  placeholder="#0284C7"
                  className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg tabular-nums"
                />
              </div>
              {fieldErrors.accent_color && (
                <span className="caption-5 text-destructive">{fieldErrors.accent_color}</span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="biz-name" className="title-4 text-fg">
              Business Name
            </label>
            <input
              id="biz-name"
              type="text"
              required
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
            {fieldErrors.name && <span className="caption-5 text-destructive">{fieldErrors.name}</span>}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="biz-hours" className="title-4 text-fg">
              Business Hours
            </label>
            <input
              id="biz-hours"
              type="text"
              maxLength={200}
              value={businessHours}
              onChange={(e) => setBusinessHours(e.target.value)}
              placeholder="Mon–Sat, 8:00 AM – 6:00 PM"
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <div className="flex flex-col gap-2 md:col-span-2">
            <label htmlFor="biz-tagline" className="title-4 text-fg">
              Storefront Tagline
            </label>
            <input
              id="biz-tagline"
              type="text"
              maxLength={160}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Reliable residential & commercial aircon cleaning, repair, and installation."
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <div className="flex flex-col gap-2 md:col-span-2">
            <label htmlFor="biz-about" className="title-4 text-fg">
              About Your Business
            </label>
            <textarea
              id="biz-about"
              rows={3}
              maxLength={2000}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Tell customers about your team, certifications, warranty, and service standards."
              className="w-full rounded-lg border border-border-strong bg-surface px-4 py-3 text-base text-fg"
            />
          </div>
        </div>

        {/* Live Storefront Hero Swatch Preview */}
        <div
          aria-label="Live storefront hero preview"
          className="mt-6 overflow-hidden rounded-xl border border-border bg-canvas"
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 caption-5"
            style={{ backgroundColor: previewPrimary, color: primaryFg }}
          >
            <span className="font-medium">
              {city.trim() || "Metro Area"}{province.trim() ? `, ${province.trim()}` : ""}
            </span>
            <span className="opacity-90">{businessHours.trim() || "Scheduling by inquiry"}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt="" className="size-full object-contain p-1" />
                ) : (
                  <span
                    className="flex size-full items-center justify-center text-sm font-bold"
                    style={{ backgroundColor: previewPrimary, color: primaryFg }}
                  >
                    {businessInitials(name || initial.name)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold"
                    style={{ backgroundColor: previewAccent, color: accentFg }}
                  >
                    Aircon Sales &amp; Servicing
                  </span>
                </div>
                <p className="mt-1 truncate title-3 font-bold text-fg">{name.trim() || initial.name}</p>
                <p className="truncate caption-5 text-fg-muted">
                  {tagline.trim() || "Reliable aircon installation, cleaning, preventive maintenance, and diagnostics."}
                </p>
              </div>
            </div>
            <span
              className="inline-flex min-h-9 shrink-0 items-center rounded-lg px-3.5 py-1.5 caption-5 font-semibold"
              style={{ backgroundColor: previewPrimary, color: primaryFg }}
            >
              Book a Service
            </span>
          </div>
        </div>
      </section>

      {/* 2. Contact, Address & Localization */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
        <div className="flex items-center gap-2.5 border-b border-border pb-4">
          <MapPin aria-hidden="true" className="size-5 text-accent-strong" />
          <h2 className="title-1 text-fg">Contact, Location &amp; Localization</h2>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="biz-phone" className="title-4 text-fg">
              Phone Number
            </label>
            <input
              id="biz-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0917 123 4567"
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="biz-email" className="title-4 text-fg">
              Public Email
            </label>
            <input
              id="biz-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hello@business.ph"
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="biz-address" className="title-4 text-fg">
              Street Address
            </label>
            <input
              id="biz-address"
              type="text"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="biz-barangay" className="title-4 text-fg">
              Barangay
            </label>
            <input
              id="biz-barangay"
              type="text"
              value={barangay}
              onChange={(e) => setBarangay(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="biz-city" className="title-4 text-fg">
              City / Municipality
            </label>
            <input
              id="biz-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="biz-province" className="title-4 text-fg">
              Province / Region
            </label>
            <input
              id="biz-province"
              type="text"
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="biz-postal" className="title-4 text-fg">
              Postal Code
            </label>
            <input
              id="biz-postal"
              type="text"
              maxLength={10}
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
            />
          </div>

          <Combobox
            label="Timezone"
            allLabel="Select timezone"
            options={TIMEZONE_OPTIONS}
            value={timezone}
            onChange={(v) => {
              if (v) setTimezone(v);
            }}
          />

          <Combobox
            label="Currency"
            allLabel="Select currency"
            options={CURRENCY_OPTIONS}
            value={currency}
            onChange={(v) => {
              if (v) setCurrency(v);
            }}
          />
        </div>
      </section>

      {/* 3. Service Coverage Areas */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <MapPin aria-hidden="true" className="size-5 text-accent-strong" />
            <h2 className="title-1 text-fg">Service Coverage Areas</h2>
          </div>
          <button
            type="button"
            onClick={() => setCoverage((prev) => [...prev, { city: "", barangaysText: "" }])}
            className={buttonClasses("secondary", "sm")}
          >
            <Plus aria-hidden="true" className="size-4" />
            <span>Add city</span>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          {coverage.length === 0 ? (
            <p className="body-6 text-fg-muted">
              No coverage areas added yet. Add the cities and barangays your technicians serve so customers can find you in the provider directory.
            </p>
          ) : (
            coverage.map((row, idx) => (
              <div
                key={`cov-${idx}`}
                className="grid gap-3 rounded-lg border border-border bg-surface-muted p-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
              >
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`cov-city-${idx}`} className="caption-1 text-fg">
                    City
                  </label>
                  <input
                    id={`cov-city-${idx}`}
                    type="text"
                    value={row.city}
                    onChange={(e) =>
                      setCoverage((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, city: e.target.value } : item)),
                      )
                    }
                    placeholder="Makati"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`cov-brgy-${idx}`} className="caption-1 text-fg">
                    Barangays (comma-separated)
                  </label>
                  <input
                    id={`cov-brgy-${idx}`}
                    type="text"
                    value={row.barangaysText}
                    onChange={(e) =>
                      setCoverage((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, barangaysText: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Bel-Air, Poblacion, San Lorenzo"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Remove coverage city ${idx + 1}`}
                  onClick={() => setCoverage((prev) => prev.filter((_, i) => i !== idx))}
                  className="inline-flex size-11 items-center justify-center rounded-lg border border-border-strong bg-surface text-destructive hover:bg-surface-muted"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 4. Service Rates */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <Wrench aria-hidden="true" className="size-5 text-accent-strong" />
            <h2 className="title-1 text-fg">Service Rates</h2>
          </div>
          <button
            type="button"
            onClick={() =>
              setRates((prev) => [
                ...prev,
                {
                  id: `rate-${Date.now().toString(36)}`,
                  name: "",
                  price: 0,
                  unit: "per unit",
                  description: null,
                },
              ])
            }
            className={buttonClasses("secondary", "sm")}
          >
            <Plus aria-hidden="true" className="size-4" />
            <span>Add service rate</span>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          {rates.length === 0 ? (
            <p className="body-6 text-fg-muted">
              No service rates listed yet. Add transparent cleaning, freon recharge, or installation rates to display on your storefront.
            </p>
          ) : (
            rates.map((rate, idx) => (
              <div
                key={rate.id}
                className="grid gap-3 rounded-lg border border-border bg-surface-muted p-4 md:grid-cols-12 md:items-end"
              >
                <div className="flex flex-col gap-1.5 md:col-span-4">
                  <label htmlFor={`rate-name-${idx}`} className="caption-1 text-fg">
                    Service Name
                  </label>
                  <input
                    id={`rate-name-${idx}`}
                    type="text"
                    value={rate.name}
                    onChange={(e) =>
                      setRates((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)),
                      )
                    }
                    placeholder="Split-Type General Cleaning"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label htmlFor={`rate-price-${idx}`} className="caption-1 text-fg">
                    Price ({currency})
                  </label>
                  <input
                    id={`rate-price-${idx}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={rate.price}
                    onChange={(e) =>
                      setRates((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, price: Number(e.target.value) || 0 } : r,
                        ),
                      )
                    }
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label htmlFor={`rate-unit-${idx}`} className="caption-1 text-fg">
                    Unit
                  </label>
                  <input
                    id={`rate-unit-${idx}`}
                    type="text"
                    value={rate.unit ?? ""}
                    onChange={(e) =>
                      setRates((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, unit: e.target.value || null } : r)),
                      )
                    }
                    placeholder="per unit"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>
                <div className="flex flex-col gap-1.5 md:col-span-3">
                  <label htmlFor={`rate-desc-${idx}`} className="caption-1 text-fg">
                    Short Description
                  </label>
                  <input
                    id={`rate-desc-${idx}`}
                    type="text"
                    value={rate.description ?? ""}
                    onChange={(e) =>
                      setRates((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, description: e.target.value || null } : r,
                        ),
                      )
                    }
                    placeholder="Includes coil wash & pressure check"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>
                <div className="flex justify-end md:col-span-1">
                  <button
                    type="button"
                    aria-label={`Remove service rate ${idx + 1}`}
                    onClick={() => setRates((prev) => prev.filter((_, i) => i !== idx))}
                    className="inline-flex size-11 items-center justify-center rounded-lg border border-border-strong bg-surface text-destructive hover:bg-surface-muted"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 5. AC Unit Catalog */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <Snowflake aria-hidden="true" className="size-5 text-accent-strong" />
            <h2 className="title-1 text-fg">AC Unit Catalog</h2>
          </div>
          <button
            type="button"
            onClick={() =>
              setCatalog((prev) => [
                ...prev,
                {
                  id: `unit-${Date.now().toString(36)}`,
                  brand: "",
                  model: "",
                  type: "Split Type",
                  hp: "1.5 HP",
                  inverter: true,
                  price: 0,
                  description: null,
                },
              ])
            }
            className={buttonClasses("secondary", "sm")}
          >
            <Plus aria-hidden="true" className="size-4" />
            <span>Add AC unit</span>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          {catalog.length === 0 ? (
            <p className="body-6 text-fg-muted">
              No AC units listed yet. Showcase the aircon brands and models you sell with transparent pricing.
            </p>
          ) : (
            catalog.map((unit, idx) => (
              <div
                key={unit.id}
                className="flex flex-col gap-3 rounded-lg border border-border bg-surface-muted p-4"
              >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`unit-brand-${idx}`} className="caption-1 text-fg">
                      Brand
                    </label>
                    <input
                      id={`unit-brand-${idx}`}
                      type="text"
                      value={unit.brand}
                      onChange={(e) =>
                        setCatalog((prev) =>
                          prev.map((u, i) => (i === idx ? { ...u, brand: e.target.value } : u)),
                        )
                      }
                      placeholder="Daikin"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`unit-model-${idx}`} className="caption-1 text-fg">
                      Model
                    </label>
                    <input
                      id={`unit-model-${idx}`}
                      type="text"
                      value={unit.model}
                      onChange={(e) =>
                        setCatalog((prev) =>
                          prev.map((u, i) => (i === idx ? { ...u, model: e.target.value } : u)),
                        )
                      }
                      placeholder="D-Smart Queen 1.5HP"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                  <Combobox
                    label="Unit Type"
                    allLabel="Select type"
                    options={UNIT_TYPE_OPTIONS}
                    value={unit.type}
                    onChange={(v) => {
                      if (v) {
                        setCatalog((prev) =>
                          prev.map((u, i) => (i === idx ? { ...u, type: v } : u)),
                        );
                      }
                    }}
                  />
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`unit-hp-${idx}`} className="caption-1 text-fg">
                      Horsepower (HP)
                    </label>
                    <input
                      id={`unit-hp-${idx}`}
                      type="text"
                      value={unit.hp}
                      onChange={(e) =>
                        setCatalog((prev) =>
                          prev.map((u, i) => (i === idx ? { ...u, hp: e.target.value } : u)),
                        )
                      }
                      placeholder="1.5 HP"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto_auto] sm:items-end">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`unit-price-${idx}`} className="caption-1 text-fg">
                      Price ({currency})
                    </label>
                    <input
                      id={`unit-price-${idx}`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={unit.price}
                      onChange={(e) =>
                        setCatalog((prev) =>
                          prev.map((u, i) =>
                            i === idx ? { ...u, price: Number(e.target.value) || 0 } : u,
                          ),
                        )
                      }
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`unit-desc-${idx}`} className="caption-1 text-fg">
                      Description
                    </label>
                    <input
                      id={`unit-desc-${idx}`}
                      type="text"
                      value={unit.description ?? ""}
                      onChange={(e) =>
                        setCatalog((prev) =>
                          prev.map((u, i) =>
                            i === idx ? { ...u, description: e.target.value || null } : u,
                          ),
                        )
                      }
                      placeholder="Free standard installation up to 10ft"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                  <label className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong bg-surface px-3 py-2 body-6 text-fg">
                    <input
                      type="checkbox"
                      checked={unit.inverter}
                      onChange={(e) =>
                        setCatalog((prev) =>
                          prev.map((u, i) => (i === idx ? { ...u, inverter: e.target.checked } : u)),
                        )
                      }
                      className="size-4 accent-[var(--primary)]"
                    />
                    <span>Inverter</span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove AC unit ${idx + 1}`}
                    onClick={() => setCatalog((prev) => prev.filter((_, i) => i !== idx))}
                    className="inline-flex size-11 items-center justify-center rounded-lg border border-border-strong bg-surface text-destructive hover:bg-surface-muted"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link href={storefrontUrl} className={buttonClasses("secondary", "md")}>
              <ExternalLink aria-hidden="true" className="size-4" />
              <span>View Storefront</span>
            </Link>
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className={buttonClasses("primary", "md", "disabled:opacity-60")}
            >
              {saving ? (
                <>
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save aria-hidden="true" className="size-4" />
                  <span>Save storefront settings</span>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
