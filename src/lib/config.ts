export const appConfig = {
  name: "ATech Aircon",
  appUrl: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001").replace(/\/+$/, ""),
  marketingUrl: (process.env.NEXT_PUBLIC_MARKETING_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  rootDomain: (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "aircon.atech.com").trim().toLowerCase(),
  publicApiUrl: (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/v1").replace(/\/+$/, ""),
} as const;

/** Server-only API base URL (prefers internal API_URL if configured). */
export function getServerApiUrl(): string {
  return (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/v1").replace(/\/+$/, "");
}

/** Server-only shared secret sent as X-BFF-Secret so the PHP API trusts X-Client-IP. */
export function getBffSharedSecret(): string {
  return (process.env.BFF_SHARED_SECRET ?? "").trim();
}
