import type { StorefrontBlock } from "@/lib/storefront-blocks";
import { sanitizeStorefrontCss, sanitizeStorefrontHtml } from "@/lib/storefront-sanitize";

export type AiStylePreset = "modern-hvac" | "promo-focused" | "commercial-b2b" | "luxury-minimal";

export interface AiStorefrontRequest {
  prompt: string;
  stylePreset: AiStylePreset;
  businessName: string;
  cityLabel?: string;
  tagline?: string;
}

export interface AiStorefrontResult {
  blocks: StorefrontBlock[];
  customCss: string;
  primaryColor: string;
  accentColor: string;
  designLabel: string;
  summary: string;
  engine: "gemini" | "smart-local";
}

export const AI_STYLE_PRESETS: { id: AiStylePreset; label: string; description: string }[] = [
  { id: "modern-hvac", label: "Modern HVAC", description: "Balanced hero, services, trust story, FAQ, and booking." },
  { id: "promo-focused", label: "Promo-First", description: "Leads with a high-visibility offer banner and fast booking CTA." },
  { id: "commercial-b2b", label: "Commercial B2B", description: "Highlights PMS contracts, multi-unit fleets, and SLA guarantees." },
  { id: "luxury-minimal", label: "Clean Minimal", description: "Editorial spacing, crisp typography, and streamlined sections." },
];

export const AI_PROMPT_IDEAS: { label: string; prompt: string; preset: AiStylePreset }[] = [
  {
    label: "Summer Promo",
    prompt: "Create a summer promo storefront with a 15% discount for 2+ split-type units, 30-day warranty story, and inverter cleaning FAQs.",
    preset: "promo-focused",
  },
  {
    label: "Commercial & Office HVAC",
    prompt: "Build a B2B commercial aircon servicing storefront highlighting quarterly PMS contracts, cassette and floor-mounted units, and priority dispatch.",
    preset: "commercial-b2b",
  },
  {
    label: "Same-Day Express Cleaning",
    prompt: "Highlight same-day express aircon cleaning with protective drip bags, transparent pricing, and a custom HTML fast-booking highlight card.",
    preset: "modern-hvac",
  },
  {
    label: "Luxury Minimalist",
    prompt: "Design a clean minimalist storefront for high-end condo and residential inverter aircon installations with refined typography.",
    preset: "luxury-minimal",
  },
];

function extractDiscount(prompt: string): string | null {
  const match = prompt.match(/(\d{1,2}%|₱\s?[\d,]+)/i);
  return match ? match[1].trim() : null;
}

function pickAiDesignPalette(
  prompt: string,
  preset: AiStylePreset,
): { primaryColor: string; accentColor: string; designLabel: string; designCss: string } {
  const lower = prompt.toLowerCase();

  // Explicit color requests in the user's prompt override preset defaults
  let primaryColor: string;
  let accentColor: string;
  let designLabel: string;

  if (/\b(green|emerald|eco|nature|forest)\b/.test(lower)) {
    primaryColor = "#064E3B";
    accentColor = "#059669";
    designLabel = "Eco Emerald";
  } else if (/\b(purple|violet|indigo|royal)\b/.test(lower)) {
    primaryColor = "#312E81";
    accentColor = "#6366F1";
    designLabel = "Royal Indigo";
  } else if (/\b(red|crimson|ruby|bold red)\b/.test(lower)) {
    primaryColor = "#7F1D1D";
    accentColor = "#DC2626";
    designLabel = "Bold Crimson";
  } else if (/\b(orange|amber|warm|gold|sun)\b/.test(lower)) {
    primaryColor = "#1E3A8A";
    accentColor = "#D97706";
    designLabel = "Warm Amber & Navy";
  } else if (/\b(teal|aqua|mint|frost|ice)\b/.test(lower)) {
    primaryColor = "#134E4A";
    accentColor = "#0D9488";
    designLabel = "Arctic Teal";
  } else if (/\b(black|obsidian|monochrome|minimal|luxury)\b/.test(lower) || preset === "luxury-minimal") {
    primaryColor = "#0F172A";
    accentColor = "#0F766E";
    designLabel = "Obsidian Minimal";
  } else if (preset === "promo-focused") {
    primaryColor = "#1E3A8A";
    accentColor = "#EA580C";
    designLabel = "High-Impact Promo";
  } else if (preset === "commercial-b2b") {
    primaryColor = "#1E293B";
    accentColor = "#0369A1";
    designLabel = "Corporate Slate";
  } else {
    primaryColor = "#0F294A";
    accentColor = "#0284C7";
    designLabel = "Modern HVAC Blue";
  }

  let designCss: string;
  if (preset === "luxury-minimal") {
    designCss = `.storefront-canvas h1, .storefront-canvas h2 { letter-spacing: -0.03em; font-weight: 700; }
.storefront-canvas article { border-radius: 1.5rem; border-color: rgba(148, 163, 184, 0.35); }
.storefront-canvas section { padding-top: 1.25rem; }`;
  } else if (preset === "promo-focused") {
    designCss = `.storefront-canvas h1, .storefront-canvas h2 { letter-spacing: -0.02em; }
.storefront-canvas article { border-radius: 1.25rem; border-width: 1.5px; }
.storefront-canvas a, .storefront-canvas button { border-radius: 9999px; }`;
  } else if (preset === "commercial-b2b") {
    designCss = `.storefront-canvas h1, .storefront-canvas h2 { letter-spacing: -0.015em; }
.storefront-canvas article { border-radius: 0.5rem; }
.storefront-canvas a, .storefront-canvas button { border-radius: 0.375rem; }`;
  } else {
    designCss = `.storefront-canvas h1, .storefront-canvas h2 { letter-spacing: -0.02em; }
.storefront-canvas article { border-radius: 1rem; }`;
  }

  return { primaryColor, accentColor, designLabel, designCss };
}

/** Deterministic, zero-config HVAC storefront AI synthesizer (used when GEMINI_API_KEY is unset or unavailable). */
export function synthesizeStorefrontLocally(req: AiStorefrontRequest): AiStorefrontResult {
  const lower = req.prompt.toLowerCase();
  const shop = req.businessName.trim() || "Our Aircon Shop";
  const area = req.cityLabel?.trim() || "your area";
  const discount = extractDiscount(req.prompt);

  const isCommercial =
    req.stylePreset === "commercial-b2b" || /\b(b2b|commercial|office|corporate|contract|fleet|building|restaurant)\b/.test(lower);
  const isPromo =
    req.stylePreset === "promo-focused" || /\b(promo|discount|sale|summer|rainy|bundle|offer|free|save|%)\b/.test(lower);
  const isExpress = /\b(same[\s-]?day|express|urgent|fast|emergency|24\/7|quick)\b/.test(lower);
  const isLuxury = req.stylePreset === "luxury-minimal" || /\b(luxury|minimal|condo|premium|clean|modern|editorial)\b/.test(lower);
  const wantsHtmlCard = /\b(html|code|custom|badge|card|express|ribbon|table)\b/.test(lower) || isExpress;

  const heroHeading = isCommercial
    ? `${shop} — Commercial HVAC & Preventive Maintenance`
    : isExpress
      ? `${shop} — Same-Day Aircon Cleaning & Repair`
      : isLuxury
        ? `${shop} — Precision Inverter Aircon Care`
        : `${shop} — Trusted Aircon Sales & Servicing`;

  const promoBlock: StorefrontBlock = {
    id: "ai-promo-1",
    type: "promo_banner",
    visible: true,
    data: {
      badge: isCommercial
        ? "Commercial PMS Contracts"
        : isExpress
          ? "Priority Dispatch"
          : "Seasonal Offer",
      heading: discount
        ? `Save ${discount} on multi-unit aircon servicing`
        : isCommercial
          ? "Quarterly PMS packages for offices, clinics, and commercial spaces"
          : "Book 2 or more aircon units and get a free cooling performance check",
      body: isCommercial
        ? `Dedicated technicians, itemized BIR-ready invoicing, and scheduled preventive maintenance across ${area}.`
        : `Full coil flush, blower descaling, drain line clearing, and airflow temperature test in ${area}.`,
      cta_label: isCommercial ? "Request Commercial Quote" : "Claim Offer Now",
      cta_target: "#book-service",
      tone: "accent",
    },
  };

  const storyBlock: StorefrontBlock = {
    id: "ai-story-1",
    type: "rich_text",
    visible: true,
    data: {
      badge: isCommercial ? "Why Businesses Choose Us" : "Our Workmanship Guarantee",
      heading: isCommercial
        ? "Zero-downtime scheduling for your team and customers"
        : "30-day workmanship warranty with spotless home protection",
      body: isCommercial
        ? `${shop} tracks every aircon unit by serial number, room location, and PMS schedule so your facilities stay cool year-round without surprise breakdowns.`
        : `Every ${shop} visit includes waterproof wash bags, floor protection, calibrated pressure checks, and transparent peso pricing with zero hidden charges.`,
    },
  };

  const faqBlock: StorefrontBlock = {
    id: "ai-faq-1",
    type: "faq",
    visible: true,
    data: {
      heading: isCommercial ? "Commercial Maintenance FAQs" : "Frequently Asked Questions",
      items: isCommercial
        ? [
            {
              question: "Do you handle multi-unit offices, cassettes, and floor-mounted systems?",
              answer: "Yes. We service wall-mounted split inverters, ceiling cassettes, floor-mounted, and light commercial setups.",
            },
            {
              question: "Can we schedule preventive maintenance after office hours or on weekends?",
              answer: "Yes. Mention your preferred window in the booking form and our dispatch team will coordinate around your operations.",
            },
            {
              question: "Do you provide itemized invoices and service logs per unit?",
              answer: "Every visit is logged against each AC unit with parts/freon details and next PMS due dates.",
            },
          ]
        : [
            {
              question: "How often should split-type inverter units be cleaned?",
              answer: "Every 3 to 4 months for heavy daily use, or every 6 months for moderate residential use, to keep electricity bills low.",
            },
            {
              question: "Do you bring protective covers so our walls and bed stay dry?",
              answer: "Yes. Our technicians set up full waterproof wash bags and clean the work area before leaving.",
            },
            {
              question: "What payment methods do you accept?",
              answer: "We accept Cash, GCash, and Bank Transfer with official receipt or acknowledgement receipt tracking.",
            },
          ],
    },
  };

  const htmlHighlightBlock: StorefrontBlock = {
    id: "ai-html-1",
    type: "custom_html",
    visible: true,
    data: {
      heading: "Service Guarantee Highlights",
      html: sanitizeStorefrontHtml(
        `<div class="ai-guarantee-grid">
  <div class="ai-g-card"><strong>Fast Dispatch</strong><p>Prompt technician scheduling across ${area}.</p></div>
  <div class="ai-g-card"><strong>Transparent Rates</strong><p>Clear upfront peso estimates before work begins.</p></div>
  <div class="ai-g-card"><strong>Unit History</strong><p>Digital service logs &amp; PMS reminders for every unit.</p></div>
</div>`,
      ),
      css: sanitizeStorefrontCss(
        `.ai-guarantee-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
.ai-g-card { padding: 1.25rem; border-radius: 1rem; border: 1px solid var(--color-border); background: var(--color-surface); }
.ai-g-card strong { display: block; font-size: 0.95rem; margin-bottom: 0.35rem; color: var(--color-fg); }
.ai-g-card p { margin: 0; font-size: 0.85rem; color: var(--color-fg-muted); }`,
        4000,
      ),
    },
  };

  const ctaBlock: StorefrontBlock = {
    id: "ai-cta-1",
    type: "cta_callout",
    visible: true,
    data: {
      badge: "Ready to Book?",
      heading: `Schedule your ${isCommercial ? "commercial HVAC" : "aircon"} visit with ${shop}`,
      body: "Submit your preferred date and unit details below—our team confirms promptly.",
      cta_label: "Book Now",
      cta_target: "#book-service",
      tone: "primary",
    },
  };

  const blocks: StorefrontBlock[] = [
    { id: "blk-hero", type: "hero", visible: true, data: { heading: heroHeading } },
  ];

  if (isPromo) {
    blocks.push(promoBlock);
  }
  blocks.push({
    id: "blk-services",
    type: "services",
    visible: true,
    data: { heading: isCommercial ? "Commercial HVAC Services & Rates" : "" },
  });
  if (wantsHtmlCard) {
    blocks.push(htmlHighlightBlock);
  }
  blocks.push({ id: "blk-catalog", type: "ac_catalog", visible: true, data: {} });
  if (!isPromo) {
    blocks.push(promoBlock);
  }
  blocks.push(storyBlock);
  blocks.push({ id: "blk-coverage", type: "coverage_areas", visible: true, data: {} });
  blocks.push(faqBlock);
  blocks.push(ctaBlock);
  blocks.push({ id: "blk-inquiry", type: "inquiry_form", visible: true, data: {} });

  const design = pickAiDesignPalette(req.prompt, req.stylePreset);

  return {
    blocks,
    customCss: design.designCss,
    primaryColor: design.primaryColor,
    accentColor: design.accentColor,
    designLabel: design.designLabel,
    summary: `Generated a ${blocks.length}-section ${AI_STYLE_PRESETS.find((p) => p.id === req.stylePreset)?.label ?? "Modern HVAC"} storefront with the ${design.designLabel} design.`,
    engine: "smart-local",
  };
}
