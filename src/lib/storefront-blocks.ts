export type BuiltInBlockType =
  | "hero"
  | "services"
  | "service_rates"
  | "ac_catalog"
  | "coverage_areas"
  | "inquiry_form";

export type CustomBlockType = "promo_banner" | "rich_text" | "faq" | "cta_callout" | "custom_html";

export type StorefrontBlockType = BuiltInBlockType | CustomBlockType;

export type BlockTone = "primary" | "accent" | "surface";

export interface FaqItem {
  question: string;
  answer: string;
}

export interface StorefrontBlockData {
  badge?: string;
  heading?: string;
  body?: string;
  cta_label?: string;
  cta_target?: string;
  tone?: BlockTone;
  items?: FaqItem[];
  html?: string;
  css?: string;
}

export interface StorefrontBlock {
  id: string;
  type: StorefrontBlockType;
  visible: boolean;
  data: StorefrontBlockData;
}

export interface BlockDefinition {
  type: StorefrontBlockType;
  label: string;
  description: string;
  category: "built_in" | "custom";
}

export const CTA_TARGET_OPTIONS = [
  { value: "#book-service", label: "Booking & Inquiry Form (#book-service)" },
  { value: "#services", label: "Core Services (#services)" },
  { value: "#rates", label: "Service Rates (#rates)" },
  { value: "#catalog", label: "AC Unit Catalog (#catalog)" },
  { value: "#coverage", label: "Service Coverage Areas (#coverage)" },
  { value: "#top", label: "Top of Page (#top)" },
] as const;

export const BLOCK_DEFINITIONS: BlockDefinition[] = [
  {
    type: "hero",
    label: "Hero Banner",
    description: "Main shop headline, brand badge, quick summary, and booking CTA.",
    category: "built_in",
  },
  {
    type: "services",
    label: "Core Services",
    description: "Cleaning, repair & freon, and installation showcase cards.",
    category: "built_in",
  },
  {
    type: "service_rates",
    label: "Service Rates",
    description: "Your published transparent pricing table.",
    category: "built_in",
  },
  {
    type: "ac_catalog",
    label: "AC Unit Catalog",
    description: "Inverter and window-type aircon units available for sale.",
    category: "built_in",
  },
  {
    type: "coverage_areas",
    label: "Coverage Areas & Hours",
    description: "Cities, barangays served, and business hours.",
    category: "built_in",
  },
  {
    type: "inquiry_form",
    label: "Booking & Inquiry Form",
    description: "RA 10173 compliant online booking and quotation form.",
    category: "built_in",
  },
  {
    type: "promo_banner",
    label: "Promo Banner",
    description: "Highlight a seasonal discount, free checkup, or bundle offer.",
    category: "custom",
  },
  {
    type: "rich_text",
    label: "Text & Story Block",
    description: "Custom heading and paragraph for your story, warranty, or policies.",
    category: "custom",
  },
  {
    type: "faq",
    label: "FAQ Accordion",
    description: "Answer common customer questions about cleaning, warranty, or booking.",
    category: "custom",
  },
  {
    type: "cta_callout",
    label: "Call-to-Action Strip",
    description: "Full-width conversion banner pointing visitors to your booking form.",
    category: "custom",
  },
  {
    type: "custom_html",
    label: "Custom HTML / CSS",
    description: "Write your own HTML and scoped CSS code block with live rendering.",
    category: "custom",
  },
];

export const DEFAULT_STOREFRONT_LAYOUT: StorefrontBlock[] = [
  { id: "blk-hero", type: "hero", visible: true, data: {} },
  { id: "blk-services", type: "services", visible: true, data: {} },
  { id: "blk-rates", type: "service_rates", visible: true, data: {} },
  { id: "blk-catalog", type: "ac_catalog", visible: true, data: {} },
  { id: "blk-coverage", type: "coverage_areas", visible: true, data: {} },
  { id: "blk-inquiry", type: "inquiry_form", visible: true, data: {} },
];

export function isBuiltInBlock(type: StorefrontBlockType): type is BuiltInBlockType {
  return (
    type === "hero" ||
    type === "services" ||
    type === "service_rates" ||
    type === "ac_catalog" ||
    type === "coverage_areas" ||
    type === "inquiry_form"
  );
}

export function getBlockDefinition(type: StorefrontBlockType): BlockDefinition {
  return BLOCK_DEFINITIONS.find((d) => d.type === type) ?? BLOCK_DEFINITIONS[0];
}

export function createStorefrontBlock(type: StorefrontBlockType, suffix?: string): StorefrontBlock {
  const id = `blk-${type.replace(/_/g, "-")}-${suffix ?? Date.now().toString(36).slice(-5)}`;
  switch (type) {
    case "promo_banner":
      return {
        id,
        type,
        visible: true,
        data: {
          badge: "Limited-Time Offer",
          heading: "Save 15% when you book 2 or more aircon units",
          body: "Includes full coil flush, drain line clearing, and cooling performance check.",
          cta_label: "Claim Offer",
          cta_target: "#book-service",
          tone: "accent",
        },
      };
    case "rich_text":
      return {
        id,
        type,
        visible: true,
        data: {
          badge: "Why Choose Us",
          heading: "Licensed technicians with a 30-day workmanship guarantee",
          body: "We arrive on time with complete protective gear so your home stays spotless after every service visit.",
        },
      };
    case "faq":
      return {
        id,
        type,
        visible: true,
        data: {
          heading: "Frequently Asked Questions",
          items: [
            {
              question: "How often should I have my aircon cleaned?",
              answer: "Every 3 to 6 months depending on daily usage and dust exposure.",
            },
            {
              question: "Do you provide a service warranty?",
              answer: "Yes, all cleaning and repair visits include our workmanship warranty.",
            },
          ],
        },
      };
    case "cta_callout":
      return {
        id,
        type,
        visible: true,
        data: {
          badge: "Ready to Cool Down?",
          heading: "Book a technician visit in under 2 minutes",
          body: "Pick your preferred schedule and receive fast confirmation from our team.",
          cta_label: "Schedule Now",
          cta_target: "#book-service",
          tone: "primary",
        },
      };
    case "custom_html":
      return {
        id,
        type,
        visible: true,
        data: {
          heading: "Custom HTML Block",
          html: `<div class="custom-card">\n  <h3>Same-Day Express Aircon Cleaning</h3>\n  <p>Book before 11:00 AM for priority afternoon dispatch across our service areas.</p>\n  <a class="custom-btn" href="#inquire">Reserve Slot &rarr;</a>\n</div>`,
          css: `.custom-card { padding: 1.5rem; border-radius: 1rem; border: 1px solid #cbd5e1; background: linear-gradient(135deg, #f8fafc, #e0f2fe); color: #0f172a; }\n.custom-card h3 { font-size: 1.25rem; font-weight: 700; margin: 0 0 0.5rem; }\n.custom-card p { margin: 0 0 1rem; opacity: 0.85; }\n.custom-btn { display: inline-block; padding: 0.6rem 1.1rem; border-radius: 0.5rem; background: #0f294a; color: #ffffff; font-weight: 600; text-decoration: none; }`,
        },
      };
    default:
      return {
        id,
        type,
        visible: true,
        data: {},
      };
  }
}

/** Returns the saved layout when present and non-empty, otherwise the default 6-section storefront layout. */
export function resolveStorefrontLayout(layout: StorefrontBlock[] | null | undefined): StorefrontBlock[] {
  if (!Array.isArray(layout) || layout.length === 0) {
    return DEFAULT_STOREFRONT_LAYOUT.map((b) => ({ ...b, data: { ...b.data } }));
  }
  return layout;
}

/** Pure immutable reorder helper for drag-and-drop and keyboard up/down movement. */
export function reorderBlocks(blocks: StorefrontBlock[], fromIndex: number, toIndex: number): StorefrontBlock[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= blocks.length ||
    toIndex >= blocks.length
  ) {
    return blocks;
  }
  const next = [...blocks];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
