"use server";

import { fetchCurrentBusiness } from "@/lib/api";
import {
  type AiStorefrontRequest,
  type AiStorefrontResult,
  synthesizeStorefrontLocally,
} from "@/lib/ai-storefront-generator";
import { isModuleEnabled } from "@/lib/entitlements";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";
import type { StorefrontBlock, StorefrontBlockType } from "@/lib/storefront-blocks";
import { sanitizeStorefrontCss, sanitizeStorefrontHtml } from "@/lib/storefront-sanitize";

const ALLOWED_TYPES = new Set<StorefrontBlockType>([
  "hero",
  "services",
  "service_rates",
  "ac_catalog",
  "coverage_areas",
  "inquiry_form",
  "promo_banner",
  "rich_text",
  "faq",
  "cta_callout",
  "custom_html",
]);

async function tryGeminiGenerate(req: AiStorefrontRequest): Promise<AiStorefrontResult | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const systemInstruction = `You are an HVAC storefront page builder & visual designer AI. Return ONLY valid JSON with shape:
{"summary": "short 1-sentence summary", "designLabel": "2-3 word theme name", "primaryColor": "#0F294A", "accentColor": "#0284C7", "customCss": "safe CSS targeting .storefront-canvas for typography, card radius, and visual polish", "blocks": [{"id": "blk-1", "type": "hero|services|ac_catalog|coverage_areas|inquiry_form|promo_banner|rich_text|faq|cta_callout|custom_html", "visible": true, "data": {"badge": "...", "heading": "...", "body": "...", "cta_label": "...", "cta_target": "#book-service", "tone": "primary|accent|surface", "items": [{"question":"...","answer":"..."}], "html": "...", "css": "..."}}]}
Rules: Pick high-contrast 6-digit hex primaryColor and accentColor matching the user's requested vibe/design. Include hero, services, coverage_areas, and inquiry_form. Keep copy concise and tailored to Philippine aircon sales & servicing. Never use <script> or event handlers.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `${systemInstruction}\n\nBusiness: ${req.businessName}\nLocation: ${req.cityLabel ?? "Philippines"}\nStyle Preset: ${req.stylePreset}\nPrompt: ${req.prompt}`,
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: "application/json", temperature: 0.7 },
        }),
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText) as {
      summary?: string;
      designLabel?: string;
      primaryColor?: string;
      accentColor?: string;
      customCss?: string;
      blocks?: Array<Record<string, unknown>>;
    };
    if (!Array.isArray(parsed.blocks) || parsed.blocks.length === 0) return null;

    const cleanBlocks: StorefrontBlock[] = [];
    for (let i = 0; i < Math.min(parsed.blocks.length, 20); i++) {
      const b = parsed.blocks[i];
      const type = typeof b.type === "string" ? (b.type as StorefrontBlockType) : null;
      if (!type || !ALLOWED_TYPES.has(type)) continue;
      const rawData = typeof b.data === "object" && b.data !== null ? (b.data as Record<string, unknown>) : {};
      cleanBlocks.push({
        id: typeof b.id === "string" && /^[a-zA-Z0-9_-]{1,40}$/.test(b.id) ? b.id : `ai-${type}-${i + 1}`,
        type,
        visible: b.visible !== false,
        data: {
          ...(typeof rawData.badge === "string" ? { badge: rawData.badge.slice(0, 80) } : {}),
          ...(typeof rawData.heading === "string" ? { heading: rawData.heading.slice(0, 160) } : {}),
          ...(typeof rawData.body === "string" ? { body: rawData.body.slice(0, 2000) } : {}),
          ...(typeof rawData.cta_label === "string" ? { cta_label: rawData.cta_label.slice(0, 60) } : {}),
          ...(typeof rawData.cta_target === "string" && rawData.cta_target.startsWith("#")
            ? { cta_target: rawData.cta_target }
            : {}),
          ...(rawData.tone === "primary" || rawData.tone === "accent" || rawData.tone === "surface"
            ? { tone: rawData.tone }
            : {}),
          ...(Array.isArray(rawData.items)
            ? {
                items: rawData.items
                  .filter(
                    (it): it is { question: string; answer: string } =>
                      typeof it === "object" &&
                      it !== null &&
                      typeof (it as { question?: unknown }).question === "string" &&
                      typeof (it as { answer?: unknown }).answer === "string",
                  )
                  .slice(0, 12),
              }
            : {}),
          ...(type === "custom_html" && typeof rawData.html === "string"
            ? { html: sanitizeStorefrontHtml(rawData.html) }
            : {}),
          ...(type === "custom_html" && typeof rawData.css === "string"
            ? { css: sanitizeStorefrontCss(rawData.css, 4000) }
            : {}),
        },
      });
    }
    if (cleanBlocks.length === 0) return null;

    const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9A-Fa-f]{6}$/.test(v.trim());
    return {
      blocks: cleanBlocks,
      customCss: sanitizeStorefrontCss(parsed.customCss ?? "", 15000),
      primaryColor: isHex(parsed.primaryColor) ? parsed.primaryColor.trim().toUpperCase() : "#0F294A",
      accentColor: isHex(parsed.accentColor) ? parsed.accentColor.trim().toUpperCase() : "#0284C7",
      designLabel:
        typeof parsed.designLabel === "string" && parsed.designLabel.trim()
          ? parsed.designLabel.trim().slice(0, 40)
          : "AI Custom Theme",
      summary: typeof parsed.summary === "string" && parsed.summary.trim()
        ? parsed.summary.trim()
        : `Generated a ${cleanBlocks.length}-section storefront layout and visual design with Gemini AI.`,
      engine: "gemini",
    };
  } catch {
    return null;
  }
}

export async function generateAiStorefrontAction(
  slug: string,
  req: AiStorefrontRequest,
): Promise<{ ok: boolean; result: AiStorefrontResult | null; error: string | null }> {
  const mode = await getRoutingMode();
  const user = await requireTenantSession(slug, mode);
  if (user.role !== "business_admin") {
    return { ok: false, result: null, error: "Only business administrators can use the AI Storefront Builder." };
  }

  const token = await getSessionToken();
  if (!token) {
    return { ok: false, result: null, error: "Session expired. Please sign in again." };
  }

  const { business, error } = await fetchCurrentBusiness(token);
  if (error || !business) {
    return { ok: false, result: null, error: error ?? "Unable to verify plan entitlements." };
  }

  if (!isModuleEnabled(business.modules, "ai_storefront_builder")) {
    return {
      ok: false,
      result: null,
      error: "AI Storefront Builder is exclusively available on the Enterprise tier. Upgrade your plan to unlock it.",
    };
  }

  const prompt = req.prompt.trim();
  if (prompt.length < 6) {
    return { ok: false, result: null, error: "Describe the storefront you want in at least 6 characters." };
  }

  const geminiResult = await tryGeminiGenerate({ ...req, prompt });
  if (geminiResult) {
    return { ok: true, result: geminiResult, error: null };
  }

  return { ok: true, result: synthesizeStorefrontLocally({ ...req, prompt }), error: null };
}
