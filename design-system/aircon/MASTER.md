# Design System Master File — ATech Aircon

> **LOGIC:** When building a specific page, first check `design-system/aircon/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file. If not, strictly follow the rules below.
> This file is the single source of truth for `marketing-site/` and `tenant-app/` (synced in Phase 5).

---

**Project:** aircon (ATech Aircon Multi-Tenant Sales & Servicing SaaS)
**Generated:** 2026-11-30 via `ui-ux-pro-max --design-system` (query: "B2B SaaS field service HVAC aircon dark blue professional")
**Category:** B2B Service
**Design Dials:** Variance 4/10 (Balanced / Modern) | Motion 3/10 (Subtle) | Density 5/10 (Standard; tenant dashboards may use a `pages/` override at density 8)
**Curated:** Palette replaced with the platform's mandated Dark Blue tokens (AGENTS.md section 3); accessible text/button roles added after WCAG contrast checks; motion moved to CSS (no GSAP dependency); icon set fixed to Lucide.

---

## Global Rules

### Color Tokens (Light / Dark)

Mandated brand tokens are kept verbatim. Roles marked *added* exist because a mandated token fails WCAG AA for that use.

| Role | Light | Dark | CSS Variable | Use |
|------|-------|------|--------------|-----|
| Primary | `#0F294A` | `#1E40AF` | `--color-primary` | Brand fills: primary buttons, header band, hero panels |
| On Primary | `#FFFFFF` | `#FFFFFF` | `--color-on-primary` | Text/icons on primary (14.6:1 / 8.7:1) |
| Accent (ice cyan) | `#0284C7` | `#38BDF8` | `--color-accent` | Icons, focus rings, borders, highlights, large text (>= 24px or 19px bold) |
| Accent Strong *(added)* | `#0369A1` | `#38BDF8` | `--color-accent-strong` | Links and accent-coloured body text (5.7:1 / 9.0:1) |
| On Accent | `#FFFFFF` | `#090F1A` | `--color-on-accent` | Text on an accent-strong fill (5.9:1 / 9.0:1) |
| Canvas | `#F8FAFC` | `#090F1A` | `--color-canvas` | Page background |
| Surface | `#FFFFFF` | `#111C2E` | `--color-surface` | Cards, panels, nav, inputs |
| Surface Muted | `#EEF2F7` | `#0D1626` | `--color-surface-muted` | Alternating sections, table stripes, skeletons |
| Foreground | `#0B1220` | `#E2E8F0` | `--color-fg` | Primary text (>= 15:1) |
| Muted Foreground | `#475569` | `#94A3B8` | `--color-fg-muted` | Secondary text (7.2:1 / 6.7:1) |
| Border | `#E2E8F0` | `#1E293B` | `--color-border` | Decorative dividers only |
| Border Strong *(added)* | `#64748B` | `#64748B` | `--color-border-strong` | Input and control boundaries (>= 3:1 non-text) |
| Success | `#15803D` | `#4ADE80` | `--color-success` | Always paired with an icon + text |
| Warning | `#B45309` | `#FBBF24` | `--color-warning` | Always paired with an icon + text |
| Destructive | `#DC2626` | `#F87171` | `--color-destructive` | Errors, destructive actions |
| Ring | `#0284C7` | `#38BDF8` | `--color-ring` | 3px focus ring with 2px offset |

**Contrast rules (verified 2026-11-30):**
- Light `#0284C7` is 3.9:1 on canvas and 4.1:1 under white text: never use it for normal-size text or as a fill behind small white text. Use `--color-accent-strong` instead.
- Dark `#1E40AF` is 2.2:1 on the dark canvas: it is a **fill** colour only, never text. Dark-mode links use `--color-accent-strong` (`#38BDF8`).
- Dark accent fills take dark text (`--color-on-accent` `#090F1A`), never white.

**Theming:** tokens live on `:root` (light) and `.dark` / `[data-theme="dark"]` (dark); default follows `prefers-color-scheme`, with a user toggle persisted to `localStorage`. Components use semantic tokens only (Tailwind theme variables), never raw hex. Tenants may override `--color-primary` and `--color-accent` on their public storefront only, and the storefront must re-check contrast for overridden values.

### Typography

- **Heading + Body:** Plus Jakarta Sans (one family, weights 400 / 500 / 600 / 700), loaded with `next/font/google` (`display: swap`, self-hosted at build; no runtime Google request).
- **Numerals:** `font-variant-numeric: tabular-nums` for prices, amounts, dates and tables.
- **Mood:** friendly, modern, SaaS, clean, approachable, professional.

| Token | Size / Line-height | Weight | Use |
|-------|--------------------|--------|-----|
| `display` | 48px / 1.1 (36px mobile) | 700 | Hero headline only |
| `h1` | 36px / 1.2 (30px mobile) | 700 | Page titles |
| `h2` | 30px / 1.25 (24px mobile) | 700 | Section titles |
| `h3` | 20px / 1.4 | 600 | Card titles |
| `body-lg` | 18px / 1.6 | 400 | Lead paragraphs |
| `body` | 16px / 1.6 | 400 | Default text (never below 16px on mobile inputs) |
| `small` | 14px / 1.5 | 500 | Labels, captions, meta |

Line length 60–75 characters on desktop (`max-w-prose`), headings use `text-wrap: balance`.

### Spacing (4px base)

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` | Tight gaps |
| `--space-sm` | `8px` | Icon gaps, inline spacing, minimum gap between tap targets |
| `--space-md` | `16px` | Standard padding, mobile page gutter |
| `--space-lg` | `24px` | Card padding, desktop gutter |
| `--space-xl` | `32px` | Large gaps |
| `--space-2xl` | `48px` | Section padding (mobile) |
| `--space-3xl` | `64px` / `96px` | Section padding (desktop) / hero |

Container: `max-w-6xl` (1152px) centred, gutters 16px (mobile) / 24px (tablet+).

### Radius & Elevation

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | `6px` | Badges, chips |
| `--radius-md` | `8px` | Buttons, inputs |
| `--radius-lg` | `12px` | Cards |
| `--radius-xl` | `16px` | Modals, hero panels |
| `--shadow-sm` | `0 1px 2px rgb(15 41 74 / 0.06)` | Inputs, subtle lift |
| `--shadow-md` | `0 4px 12px rgb(15 41 74 / 0.08)` | Cards |
| `--shadow-lg` | `0 12px 32px rgb(15 41 74 / 0.12)` | Popovers, dropdowns, modals |

Dark mode replaces shadows with a 1px `--color-border` outline plus `--color-surface` elevation; shadows are not relied on for separation.

### Z-index scale

`0` content, `10` sticky section UI, `20` header, `40` dropdown/popover, `50` cookie banner, `100` modal, `1000` toast.

---

## Component Specs

### Buttons (min height 44px, min width 44px)

- **Primary:** `bg-primary text-on-primary`, `px-5 h-11`, `rounded-md`, `font-semibold`; hover darkens via `color-mix(in oklab, var(--color-primary) 88%, black)`; transition `background-color, box-shadow 150ms ease-out`.
- **Accent CTA (one per view):** `bg-accent-strong text-on-accent`. Never `#0284C7` behind white text.
- **Secondary:** transparent, `border border-border-strong text-fg`, hover `bg-surface-muted`.
- **Ghost / link:** `text-accent-strong underline-offset-4 hover:underline`.
- **States:** visible `focus-visible` ring (3px `--color-ring`, 2px offset); `disabled` = `opacity-50 cursor-not-allowed` + `disabled` attribute; loading = spinner + `aria-busy` + disabled. No translate/scale on hover (no layout shift).

### Cards

`bg-surface border border-border rounded-lg p-6 shadow-md` (dark: no shadow). Only clickable cards get hover styling and `cursor-pointer`; the whole card is one link with a visible focus ring.

### Inputs

`h-11 px-4 text-base bg-surface border border-border-strong rounded-md`, focus `ring-3 ring-ring`. Visible `<label>` always (never placeholder-only); helper text below; error text below the field in `--color-destructive` with an icon, linked via `aria-describedby`; `aria-invalid="true"` on error.

### Searchable Select (mandatory for every dropdown)

Every select/picker is a combobox with a filter input at the top of the list (ARIA combobox pattern: `role="combobox"`, `aria-expanded`, `aria-controls`, `role="listbox"` / `role="option"`, arrow-key navigation, Enter to select, Escape to close). Native `<select>` is not used.

### Data states (mandatory for every data-fetching view)

- **Loading:** skeleton blocks in `--color-surface-muted` matching the final layout (reserve space, no CLS); `aria-busy="true"` on the region.
- **Empty:** Lucide icon + one-line explanation + one clear action.
- **Error:** `role="alert"` message in plain language + **Retry** button; never raw error text or stack traces.

### Modals / Sheets

Overlay `rgb(9 15 26 / 0.6)`, panel `bg-surface rounded-xl p-8 max-w-lg w-[calc(100%-32px)]`, focus trapped, Escape and a visible close button dismiss, focus returns to the trigger.

### Cookie banner

Fixed bottom, `z-50`, does not cover focused content (page gets bottom padding while visible). Buttons "Accept all" and "Reject non-essential" have **equal visual weight** (no dark pattern) plus a "Cookie Policy" link.

---

## Iconography

- **Library:** Lucide (`lucide-react`) only. Stroke width 2, sizes 16 / 20 / 24px (`icon-sm` / `icon-md` / `icon-lg`).
- Decorative icons beside text: `aria-hidden="true"`. Icon-only buttons: `aria-label` + 44x44px hit area.
- **No emojis anywhere** (UI, code, docs).

---

## Style Guidelines

**Style:** Accessible & Ethical — high contrast, 16px+ text, full keyboard navigation, semantic HTML, visible focus, reduced-motion support.

**Page Pattern:** Trust & Authority + Conversion
- **Conversion:** transparent pricing (all fees shown, VAT stated), low-friction registration, clear product capability proof (feature walkthroughs, real screenshots once available). No fake testimonials, logos, stats or reviews.
- **CTA Placement:** primary "Register your business" in the hero and header; secondary "Find a provider".
- **Section order (landing):** Hero (value + credibility) > Problem/outcomes > Feature overview > How it works > Pricing teaser > Provider directory teaser > FAQ > Final CTA.

---

## Motion (CSS only)

- Durations: `200ms`–`300ms` (hover/press colour and opacity), `500ms` (position/layout, menu toggle), `700ms` (section reveal). Base curve `cubic-bezier(0.22, 1, 0.36, 1)` (`ease-base`); never browser default `ease`/`linear`.
- Animate `opacity` and `transform` only. Section reveal: fade + `translateY(8px)`, content visible without JavaScript.
- `@media (prefers-reduced-motion: reduce)`: disable transitions/animations except opacity state changes.
- No auto-rotating carousels.

---

## Anti-Patterns (Do NOT Use)

- Playful/cartoon styling, AI purple/pink gradients, glassmorphism over text.
- Hidden credentials, unverifiable claims, fake reviews or counters, countdown timers.
- Emojis as icons or decoration.
- Clickable elements without `cursor-pointer`; layout-shifting hovers (scale/translate on hover).
- Low-contrast text (< 4.5:1), light `#0284C7` as small text, dark `#1E40AF` as text.
- Instant state changes with no transition; invisible focus states.
- Native `<select>` without search; raw ISO timestamps; unformatted money.
- Pre-checked consent boxes; reject options visually weaker than accept.

---

## Formatting

- **Dates:** `Nov 30, 2026` or `Nov 30, 2026 • 2:22 PM` in the user's selected timezone (default `Asia/Manila`) via `Intl.DateTimeFormat`.
- **Money:** `Intl.NumberFormat` with the selected currency (default `PHP`, e.g. `₱1,250.00`), tabular numerals.

---

## Pre-Delivery Checklist

- [ ] No emojis; Lucide icons only, consistent size and stroke
- [ ] Semantic tokens only; light and dark verified separately
- [ ] Text contrast >= 4.5:1, controls/focus >= 3:1, in both themes
- [ ] `cursor-pointer` and 150–300ms transitions on interactive elements
- [ ] Visible focus ring; logical tab order; skip link to main content
- [ ] Touch targets >= 44x44px with >= 8px spacing
- [ ] `prefers-reduced-motion` respected
- [ ] Loading (skeleton), Empty (CTA) and Error (Retry) states on every data view
- [ ] Every dropdown searchable
- [ ] Human-readable dates and formatted money
- [ ] Responsive at 375px, 768px, 1024px, 1440px; no horizontal scroll; nothing hidden behind sticky header or cookie banner
