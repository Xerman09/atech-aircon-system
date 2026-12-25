# Issues & Bug Tracker

| Date | Status | Issue | Workaround / Notes |
| :--- | :--- | :--- | :--- |
| 2026-11-30 | Resolved | Next.js 16 renamed `middleware.ts` to `proxy.ts`. | Implemented `src/proxy.ts` using Next.js 16.4.6 `proxy` export and `config.matcher`. |
| 2026-11-30 | Open | With `cacheComponents: true`, calling `notFound()` inside a `<Suspense>` boundary streams the `not-found.tsx` UI with an initial HTTP 200 status. | `not-found.tsx` renders properly with Next.js `noindex` metadata; revisit if strict HTTP 404 status is required on unknown tenant slugs. |
| 2026-11-30 | Open | `BFF_SHARED_SECRET` needs a 32+ char secret set identically in `api/.env` and `tenant-app/.env.local` (and production env vars) so API rate limits track visitor IPs rather than the Next.js server IP. | Documented in `.env.example` and `SYSTEM_DOCS.md`. |
| 2026-12-11 | Resolved | After moving the shop admin pages into the `(workspace)` folder, `tsc --noEmit` and `next build` failed on stale route types left in `.next/dev/types` by a stopped dev server. | Delete `.next/dev/types` (generated) and rebuild. |
| 2026-12-11 | Resolved | Testing Library joined a link's text and a screen-reader-only suffix with no space ("Expenses(not in your plan)"). | Sidebar links outside the plan and the booking page link now set `aria-label` directly. |
| 2026-12-24 | Open | `ExpenseTrackerView.tsx` and other views use color classes with no matching token (`text-fg-subtle`, `bg-primary-hover`), so some hover states have no color. The `danger` classes were fixed in 0.47.0 by defining the color. | Use the tokens in `globals.css` (`destructive`, `fg-muted`) instead; new code already does. |
| 2026-12-24 | Open | Other E2E specs still register with `subscription_plan`, which the API ignores, so specs for paid modules run on the Free plan. | Send `plan: "pro"`, as `expense-tracker.spec.ts` and `bank-accounts.spec.ts` now do. |
| 2026-12-25 | Open | A PMS reminder stays on the dashboard and in the PMS due filter after the unit is serviced again, because every past service record with a due date is counted, not only the latest one per unit. | Fix in `api/` `DashboardController` and `ServiceLogController`: count only the latest record per unit. The dashboard manual mentions it for now. |
