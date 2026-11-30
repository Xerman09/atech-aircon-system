# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning follows [SemVer](https://semver.org/).

## [0.2.0] - 2026-11-30
### Added
- Synced `design-system/aircon/MASTER.md`, Dark Blue light/dark semantic tokens (`globals.css`), `icon.svg`, and shared UI/utilities (`ThemeToggle`, `ButtonLink`, `Combobox`, `format.ts`) from `marketing-site/`.
- Next.js 16 `src/proxy.ts` and `src/lib/routing.ts` supporting both path-based routing (`/sites/[slug]`, `/sites/[slug]/admin`, `/super-admin`) and wildcard subdomain routing (`{slug}.aircon.atech.com`, `{slug}.localhost`).
- BFF API client (`src/lib/api.ts`) forwarding `X-BFF-Secret` and `X-Client-IP`, `httpOnly` cookie session helpers (`src/lib/session.ts`), and Server Actions (`src/lib/auth-actions.ts`) for tenant login, super-admin login, and logout.
- Portal home (`/`), public tenant storefront (`/sites/[slug]`), tenant admin login (`/sites/[slug]/admin/login`), protected tenant admin home (`/sites/[slug]/admin`), and super-admin login/placeholder pages (`/super-admin/login`, `/super-admin`).
- Vitest unit/component test suite (25 tests) and Playwright E2E suite (9 tests across 1440px, 768px, and 375px viewports covering path routing, `*.localhost` subdomain routing, `httpOnly` cookie verification, dark mode, and overflow checks).

### Fixed
- Preserved the entered email address in `LoginForm` when a React 19 Server Action returns a validation or authentication error.

## [0.1.0] - 2026-11-30
### Added
- Initial Next.js 16 (App Router, TypeScript, Tailwind CSS 4, ESLint) scaffold.
- `AGENTS.md` / `CLAUDE.md` master agent checklist, `SYSTEM_DOCS.md`, `ISSUES.md`, `.env.example`.
