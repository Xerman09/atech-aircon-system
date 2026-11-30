# ATech Aircon — Tenant App — System Documentation

**Version:** 0.1.0

## Overview
Multi-tenant application: tenant storefronts (/sites/[slug]), tenant admin (/sites/[slug]/admin), and ATech super admin (/super-admin). Deployed to Vercel (https://aircon-atech-app.vercel.app, later https://*.aircon.atech.com).

Part of the ATech Aircon Multi-Tenant Sales & Servicing SaaS Platform (`api/`, `marketing-site/`, `tenant-app/`).

## Stack
- Next.js 16 (App Router, TypeScript, `src/` directory)
- Tailwind CSS 4
- ESLint 9 (`eslint-config-next`)

## Environment Setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and adjust values.
3. `npm run dev` (port 3001)

## Checks
- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`

## Features
- Scaffold only (no features yet).
