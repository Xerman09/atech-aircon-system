export const DEFAULT_TIMEZONE = "Asia/Manila";
export const DEFAULT_CURRENCY = "PHP";

/**
 * Human-readable date in the given timezone, e.g. "Nov 30, 2026".
 * Date-only strings (YYYY-MM-DD) are treated as calendar dates in that timezone.
 */
export function formatDate(value: string | Date, timeZone: string = DEFAULT_TIMEZONE): string {
  const date = toDate(value, timeZone);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone }).format(date);
}

/** "Nov 30, 2026 • 2:22 PM" in the given timezone. */
export function formatDateTime(value: string | Date, timeZone: string = DEFAULT_TIMEZONE): string {
  const date = toDate(value, timeZone);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(date);
  return `${formatDate(date, timeZone)} • ${time}`;
}

/** Today's calendar date as YYYY-MM-DD in the given timezone (defaults to Asia/Manila). */
export function todayInTimeZone(timeZone: string = DEFAULT_TIMEZONE, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone,
    }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: DEFAULT_TIMEZONE,
    }).format(now);
  }
}

/** Locale money formatting, e.g. formatMoney(1250.5) -> "₱1,250.50". */
export function formatMoney(amount: number | string, currency: string = DEFAULT_CURRENCY): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(value)) {
    throw new RangeError(`Invalid amount: ${String(amount)}`);
  }
  const locale = currency === "PHP" ? "en-PH" : "en-US";
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

function toDate(value: string | Date, timeZone: string): Date {
  if (value instanceof Date) {
    return value;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // Noon UTC keeps the calendar day stable for every timezone within +/-12h.
    return new Date(`${value}T12:00:00Z`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Invalid date: ${value} (${timeZone})`);
  }
  return date;
}

/** "Asia/Manila" -> "Manila time (GMT+8)", so screens never show raw time zone identifiers. */
export function formatTimeZoneLabel(timeZone: string): string {
  const city = (timeZone.split("/").pop() ?? timeZone).replace(/_/g, " ");
  try {
    const offset = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value;
    return offset ? `${city} time (${offset})` : `${city} time`;
  } catch {
    return `${city} time`;
  }
}
