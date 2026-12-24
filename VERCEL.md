# Vercel Setup: Tenant App

1. In Vercel choose **Add New > Project** and import `Xerman09/atech-aircon-system`. Framework: Next.js; keep the default build settings and root directory.
2. Set the project name to `aircon-atech-app` so its address is `https://aircon-atech-app.vercel.app`.
3. Add these **Environment Variables** for **Production**, then deploy:

| Name | Value |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `https://arc.dm3system.com/v1` |
| `NEXT_PUBLIC_APP_URL` | `https://aircon-atech-app.vercel.app` |
| `NEXT_PUBLIC_MARKETING_URL` | `https://aircon-atech.vercel.app` |
| `BFF_SHARED_SECRET` | same value as `BFF_SHARED_SECRET` in the API `.env`; mark it Sensitive |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key (see below) |
| `GEMINI_API_KEY` | optional; only for the AI storefront builder |

A production build stops with a list of what is missing if a required address is left out.

## Cloudflare Turnstile (both sites share one widget)
1. In the Cloudflare dashboard, open **Turnstile** and add a widget (free). Hostnames: `aircon-atech.vercel.app` and `aircon-atech-app.vercel.app`.
2. Put the **site key** in `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in both Vercel projects, then redeploy.
3. Put the **secret key** in `TURNSTILE_SECRET_KEY` in `~/atech-api/shared/.env` on Hostinger. It takes effect at once. Never put it in Vercel.

## If Vercel gives the project a different address
The expected names may be taken. If so, update the address in both Vercel projects, in the Turnstile hostnames, and in `CORS_ALLOWED_ORIGINS` and `TENANT_APP_URL` in the API `.env`.

## Updating
Every push to `main` deploys automatically. `NEXT_PUBLIC_*` values are fixed at build time, so redeploy after changing one. When a change needs both sides, update the API first.
