/**
 * Sanitizes tenant-authored HTML and CSS snippets before rendering on the live canvas or public storefront.
 * Mirrors api/src/Support/StorefrontSettings.php so unsafe tags, event handlers, and protocols are never executed.
 */

const BLOCKED_TAGS_PAIR =
  /<\s*(script|iframe|object|embed|applet|style|link|meta|base|form|input|textarea|button|select)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const BLOCKED_TAGS_SINGLE =
  /<\s*(script|iframe|object|embed|applet|style|link|meta|base|form|input|textarea|button|select)\b[^>]*\/?>/gi;
const EVENT_HANDLER_ATTR = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const DANGEROUS_PROTOCOL = /\b(?:javascript|vbscript)\s*:/gi;
const DATA_HTML_PROTOCOL = /data\s*:\s*text\/html/gi;

export function sanitizeStorefrontHtml(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .slice(0, 8000)
    .replace(BLOCKED_TAGS_PAIR, "")
    .replace(BLOCKED_TAGS_SINGLE, "")
    .replace(EVENT_HANDLER_ATTR, "")
    .replace(DANGEROUS_PROTOCOL, "")
    .replace(DATA_HTML_PROTOCOL, "")
    .trim();
}

export function sanitizeStorefrontCss(raw: string | null | undefined, max = 15000): string {
  if (!raw) return "";
  return raw
    .slice(0, max)
    .replace(/<\/?\s*style[^>]*>/gi, "")
    .replace(/@import\b[^;]*;?/gi, "")
    .replace(/expression\s*\(/gi, "")
    .replace(DANGEROUS_PROTOCOL, "")
    .replace(/behavior\s*:/gi, "")
    .trim();
}
