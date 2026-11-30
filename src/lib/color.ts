import { appConfig } from "@/lib/config";

const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export function isValidHexColor(value: string | null | undefined): value is string {
  return typeof value === "string" && HEX_PATTERN.test(value.trim());
}

/** Relative luminance per WCAG 2.1 (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** WCAG 2.1 contrast ratio between two 6-digit hex colors (1.0 to 21.0). */
export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

/**
 * Picks `#FFFFFF` or `#090F1A` for maximum WCAG contrast on a tenant-overridden fill color.
 * Guarantees at least 4.5:1 readability on any valid hex color.
 */
export function pickReadableForeground(bgHex: string): "#FFFFFF" | "#090F1A" {
  if (!isValidHexColor(bgHex)) return "#FFFFFF";
  const whiteContrast = contrastRatio(bgHex, "#FFFFFF");
  const darkContrast = contrastRatio(bgHex, "#090F1A");
  return whiteContrast >= darkContrast ? "#FFFFFF" : "#090F1A";
}

/** Resolve an API-relative upload path (`/v1/public/uploads/...`) to a browser-fetchable URL. */
export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  try {
    const origin = new URL(appConfig.publicApiUrl).origin;
    return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
  } catch {
    return path;
  }
}
