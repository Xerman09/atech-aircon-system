import type { ServiceTypeCode } from "@/lib/inquiry-actions";

/** Maps a custom storefront service rate label to the closest booking inquiry type. */
export function inferServiceCodeFromName(name: string): ServiceTypeCode {
  const lower = name.toLowerCase();
  if (lower.includes("clean") || lower.includes("wash")) return "cleaning";
  if (lower.includes("install") || lower.includes("relocat") || lower.includes("dismantl")) {
    return "installation";
  }
  if (lower.includes("freon") || lower.includes("refrigerant") || lower.includes("charg")) {
    return "freon_charging";
  }
  if (lower.includes("pms") || lower.includes("preventive") || lower.includes("maint")) {
    return "pms";
  }
  if (lower.includes("inspect") || lower.includes("checkup") || lower.includes("diagnos")) {
    return "inspection";
  }
  if (lower.includes("repair") || lower.includes("fix") || lower.includes("troubleshoot")) {
    return "repair";
  }
  return "other";
}

/** Extracts clean 1-2 character uppercase initials for shops without an uploaded logo. */
export function businessInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => /[a-z0-9]/i.test(w));
  if (words.length === 0) return "AC";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
