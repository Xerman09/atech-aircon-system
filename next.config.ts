import type { NextConfig } from "next";

/**
 * Stops a Vercel production build that would otherwise ship with localhost fallbacks.
 * Kept in this file because Next resolves config imports from the folder it was started in.
 */
export function assertProductionEnv(env: Record<string, string | undefined> = process.env): void {
  if (env.VERCEL_ENV !== "production") return;
  const problems = ["NEXT_PUBLIC_API_URL", "NEXT_PUBLIC_APP_URL", "NEXT_PUBLIC_MARKETING_URL"].filter((name) => {
    const value = env[name] ?? "";
    return !value.startsWith("https://") || value.includes("localhost");
  }).map((name) => `${name} must be a public https:// address`);
  if ((env.BFF_SHARED_SECRET ?? "").trim().length < 32) {
    problems.push("BFF_SHARED_SECRET must match the API and have 32+ characters");
  }
  if (problems.length > 0) {
    throw new Error(`Missing production settings in Vercel (see VERCEL.md):\n- ${problems.join("\n- ")}`);
  }
  if (!env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    console.warn("NEXT_PUBLIC_TURNSTILE_SITE_KEY is empty: customer bookings will be rejected by the API.");
  }
}

assertProductionEnv();

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
