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

  const customCss =
    req.stylePreset === "luxury-minimal"
      ? `.storefront-canvas h1, .storefront-canvas h2 { letter-spacing: -0.025em; }\n.storefront-canvas article { border-radius: 1.25rem; }`
      : req.stylePreset === "promo-focused"
        ? `.storefront-canvas h1 { letter-spacing: -0.02em; }`
        : "";

  return {
    blocks,
    customCss,
    summary: `Generated a ${blocks.length}-section ${AI_STYLE_PRESETS.find((p) => p.id === req.stylePreset)?.label ?? "Modern HVAC"} storefront tailored to your prompt.`,
    engine: "smart-local",
  };
}
