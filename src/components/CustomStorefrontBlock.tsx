import { ArrowRight, ChevronDown, HelpCircle, Megaphone, Sparkles } from "lucide-react";
import type { StorefrontBlock } from "@/lib/storefront-blocks";
import { sanitizeStorefrontCss, sanitizeStorefrontHtml } from "@/lib/storefront-sanitize";

export interface CustomStorefrontBlockProps {
  block: StorefrontBlock;
  heroBg: string;
  heroFg: string;
  accentBg: string;
  accentFg: string;
}

/** Renders WordPress-style custom blocks (Promo Banner, Rich Text, FAQ, CTA Callout) on the public storefront. */
export function CustomStorefrontBlock({
  block,
  heroBg,
  heroFg,
  accentBg,
  accentFg,
}: CustomStorefrontBlockProps) {
  const { data } = block;
  const target = data.cta_target && data.cta_target.startsWith("#") ? data.cta_target : "#inquire";
  const resolvedTarget = target === "#book-service" ? "#inquire" : target === "#catalog" ? "#units" : target === "#rates" ? "#services" : target;

  if (block.type === "promo_banner" || block.type === "cta_callout") {
    const tone = data.tone ?? (block.type === "promo_banner" ? "accent" : "primary");
    const isSurface = tone === "surface";
    const bg = tone === "primary" ? heroBg : tone === "accent" ? accentBg : undefined;
    const fg = tone === "primary" ? heroFg : tone === "accent" ? accentFg : undefined;
    const Icon = block.type === "promo_banner" ? Megaphone : Sparkles;

    return (
      <section
        aria-label={data.heading || (block.type === "promo_banner" ? "Promotion" : "Call to action")}
        className={`rounded-2xl border p-6 md:p-8 ${
          isSurface ? "border-border bg-surface text-fg shadow-sm dark:shadow-none" : "border-transparent shadow-md"
        }`}
        style={!isSurface ? { backgroundColor: bg, color: fg } : undefined}
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            {data.badge && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                  isSurface ? "bg-surface-muted text-accent-strong" : "bg-black/15"
                }`}
              >
                <Icon aria-hidden="true" className="size-3.5" />
                <span>{data.badge}</span>
              </span>
            )}
            {data.heading && <h2 className="mt-2.5 heading-5">{data.heading}</h2>}
            {data.body && (
              <p className={`mt-2 body-3 whitespace-pre-line ${isSurface ? "text-fg-muted" : "opacity-90"}`}>
                {data.body}
              </p>
            )}
          </div>

          {data.cta_label && (
            <a
              href={resolvedTarget}
              className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                isSurface ? "bg-primary text-on-primary" : "bg-white text-slate-900 shadow-sm"
              }`}
            >
              <span>{data.cta_label}</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </a>
          )}
        </div>
      </section>
    );
  }

  if (block.type === "rich_text") {
    return (
      <section
        aria-label={data.heading || "About section"}
        className="rounded-2xl border border-border bg-surface p-6 shadow-sm md:p-8 dark:shadow-none"
      >
        {data.badge && <p className="caption-3 text-accent-strong">{data.badge}</p>}
        {data.heading && <h2 className="mt-1 heading-5 text-fg">{data.heading}</h2>}
        {data.body && (
          <p className="mt-3 max-w-prose body-3 whitespace-pre-line text-fg-muted">{data.body}</p>
        )}
      </section>
    );
  }

  if (block.type === "faq") {
    const items = (data.items ?? []).filter((item) => item.question.trim() !== "" && item.answer.trim() !== "");
    if (items.length === 0) return null;

    return (
      <section aria-label={data.heading || "Frequently Asked Questions"} className="flex flex-col gap-5">
        <div className="flex items-center gap-2.5">
          <HelpCircle aria-hidden="true" className="size-5 text-accent-strong" />
          <h2 className="heading-5 text-fg">{data.heading || "Frequently Asked Questions"}</h2>
        </div>
        <div className="flex flex-col gap-3">
          {items.map((item, idx) => (
            <details
              key={idx}
              className="group rounded-xl border border-border bg-surface p-4 shadow-sm dark:shadow-none"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold text-fg">
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-fg-muted transition-transform duration-200 group-open:rotate-180"
                />
              </summary>
              <p className="mt-2 border-t border-border pt-3 body-6 whitespace-pre-line text-fg-muted">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    );
  }

  if (block.type === "custom_html") {
    const safeHtml = sanitizeStorefrontHtml(data.html);
    const safeCss = sanitizeStorefrontCss(data.css, 4000);
    if (!safeHtml) return null;

    return (
      <section aria-label={data.heading || "Custom HTML section"} className="storefront-custom-html">
        {safeCss && <style dangerouslySetInnerHTML={{ __html: safeCss }} />}
        <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
      </section>
    );
  }

  return null;
}
