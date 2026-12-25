# ATech Aircon — Tenant App — System Documentation

**Version:** 0.82.0

## Overview
Multi-tenant application: tenant storefronts (`/sites/[slug]` or `{slug}.aircon.atech.com`), tenant admin (`/sites/[slug]/admin` or `{slug}.aircon.atech.com/admin`), and ATech super admin (`/super-admin`). Deployed to Vercel (`https://aircon-atech-app.vercel.app`, later `https://*.aircon.atech.com`).

Part of the ATech Aircon Multi-Tenant Sales & Servicing SaaS Platform (`api/`, `marketing-site/`, `tenant-app/`).

## Stack
- Next.js 16 (App Router, TypeScript, `src/` directory, Cache Components, `src/proxy.ts`)
- Tailwind CSS 4 + Dark Blue semantic design tokens (`design-system/aircon/MASTER.md`)
- Lucide Icons (`lucide-react`)
- Vitest + Testing Library (unit/component tests), Playwright (E2E across 1440px, 768px, 375px)

## Production Deployment
See `VERCEL.md`. The live API is `https://arc.dm3system.com/v1`.

## Environment Setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL`, `API_URL`, `NEXT_PUBLIC_ROOT_DOMAIN`, `NEXT_PUBLIC_MARKETING_URL`, and `BFF_SHARED_SECRET` (32+ chars matching `api/.env`).
3. `npm run dev` (port 3001)

## Checks
- `npm test` (Vitest)
- `npm run typecheck` (`tsc --noEmit`)
- `npm run lint` (`eslint`)
- `npm run build` (`next build`)
- `npm run test:e2e` (Playwright — runs on port 3002 by default against PHP API on port 8000)

## Architecture & Features
- **Design System & Theme (`v0.2.0`):** Synced `design-system/aircon/MASTER.md`, Dark Blue light/dark semantic tokens, Plus Jakarta Sans font, `ThemeToggle`, `ButtonLink`, `Combobox`, and `formatDate`/`formatDateTime`/`formatMoney`.
- **Dual Path & Wildcard Subdomain Routing (`src/proxy.ts`, `src/lib/routing.ts`):**
  - Path routing on `.vercel.app` and `localhost`: `/sites/[slug]`, `/sites/[slug]/admin`, `/sites/[slug]/admin/login`, `/super-admin`, `/super-admin/login`.
  - Wildcard subdomain routing on `*.aircon.atech.com` (and `*.localhost` / `*.lvh.me` locally): rewrites `/` -> `/sites/[slug]`, `/admin` -> `/sites/[slug]/admin`, etc., and sets `x-tenant-routing-mode: subdomain` so internal links stay clean.
  - Blocks `/super-admin` on tenant subdomains (404) and enforces the same reserved slug policy as `api/`.
  - Applies `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy` headers.
- **BFF API Client & HttpOnly Cookie Auth (`src/lib/api.ts`, `src/lib/session.ts`, `src/lib/auth-actions.ts`):**
  - Server Actions (`loginTenantAction`, `loginSuperAdminAction`, `logoutAction`) call the PHP API and store the Bearer token in an `httpOnly`, `sameSite: lax` cookie (`atech_session`) inaccessible to browser JavaScript.
  - Forwards `X-BFF-Secret` and `X-Client-IP` when `BFF_SHARED_SECRET` is configured.
  - Server-side session guards (`requireTenantSession`, `requireSuperAdminSession`) verify `/v1/auth/me` and enforce tenant slug & role isolation.
- **Pages (`v0.2.0`):**
  - `/` portal home
  - `/sites/[slug]` dynamic public tenant storefront (`v0.4.0`–`v0.5.0`): custom logo, WCAG-verified tenant brand colors (`src/lib/color.ts`), tagline, about, business hours, formatted Service Rates (`formatMoney`), AC Unit Catalog with Inverter badges, coverage areas, and the embedded **Public Inquiry / Booking Form** (`src/components/PublicInquiryForm.tsx`, `src/lib/inquiry-actions.ts`) with searchable Service Needed `Combobox`, `onBlur` validation, RA 10173 explicit opt-in consent checkbox (never pre-checked), and `INQ-#id` confirmation reference.
  - `/sites/[slug]/admin/settings` Tenant Storefront Customizer (`v0.4.0`, `business_admin` only): logo upload (`JPEG/PNG/WebP <= 5MB`), hex color pickers with live WCAG contrast ratio, contact/address fields, searchable `Combobox` for timezone & currency, and dynamic editors for coverage areas, service rates, and AC unit catalog.
  - `/sites/[slug]/admin/inquiries` Web Inquiry Queue (`v0.6.0`): debounced search, searchable `Combobox` filters for lead status and service type, RA 10173 consent badge, status updates, and 1-click lead-to-customer conversion (`src/components/InquiryQueueView.tsx`).
  - `/sites/[slug]/admin/customers` Customer CRM & Geotagging (`v0.6.0`): debounced search, searchable Geotag status `Combobox`, manual customer registration & edit modal with **React-Leaflet + OpenStreetMap** pin picker (`dynamic(..., { ssr: false })` in `src/components/CustomerLocationMap.tsx`), **"Get Current Location"** GPS button, manual `latitude`/`longitude` inputs, external Google Maps navigation link, and **"Manage AC Units (N)"** link (`src/components/CustomerCrmView.tsx`).
  - `/sites/[slug]/admin/customers/[id]` Customer AC Unit Registry (`v0.7.0`–`v0.8.0`): customer header summary with navigation link, debounced unit search, searchable `Combobox` filters for Unit Type and Unit Status, modal to register/edit individual aircon units, and **"Log Service"** modal (`src/components/UnitServiceLogModal.tsx`) to view per-unit service history and log new services (`service_date`, `service_type`, `status`, assigned technician, `parts_used`, `freon_type`, `freon_used_kg`, `remarks`, `next_pms_due_date` with `+3 Months` / `+6 Months` quick-set helpers).
  - `/sites/[slug]/admin/services` Service History & Automated PMS Due Filter (`v0.8.0`): tenant-wide service ledger with 1-click **Automated PMS Due Filter** tabs (`All Service Logs`, `PMS Due / Overdue (30 Days)`, `Overdue Only`, `Upcoming Scheduled PMS`), debounced search, searchable `Combobox` filters for Service Type and Job Status, and PMS Due badges (`src/components/ServiceHistoryView.tsx`, `src/lib/services.ts`, `src/lib/service-actions.ts`).
  - `/sites/[slug]/admin/invoices` Sales, Job Orders & Invoicing (`v0.9.0`–`v0.10.0`): Accounts Receivable summary KPI cards (`Total Billed`, `Total Collected`, `AR Balance Due`), debounced search + searchable `Combobox` filters (Document Type, Payment/Issue Status), transactional **Create Job Order / Invoice** modal combining `unit_sale`, `service`, `parts`, and `other` line items with live formatted currency calculations (`formatMoney`), Invoice Detail modal with itemized lines, posted payments history, and inline **Post Payment** action (`src/components/SalesInvoicingView.tsx`, `src/lib/invoices.ts`, `src/lib/invoice-actions.ts`).
  - `/sites/[slug]/admin/payments` AR Payment Ledger & Posting (`v0.10.0`): collection summary KPI cards (`Total Posted Collections`, `Cash`, `GCash`, `Bank Transfer`), debounced search across OR/AR #, reference #, invoice #, and customer, searchable Payment Method `Combobox` filter, and transactional **Post AR Payment** modal (`src/components/PostPaymentModal.tsx`, `src/components/ArPaymentLedgerView.tsx`, `src/lib/payments.ts`, `src/lib/payment-actions.ts`) sending `Idempotency-Key` headers to record partial or full payments and auto-update AR balances.
  - `/sites/[slug]/admin/expenses` Expense Tracker & Supplier Receipts (`v0.11.0`): category summary KPI cards (`Total Expenses`, `COGS & Parts`, `Fuel & Field Ops`, `Overhead`), debounced search, searchable Category `Combobox` and date-range filters, Create/Edit Expense modal with validated JPEG/PNG/WebP (`<= 5MB`) supplier receipt uploads, receipt preview modal, and admin-only soft delete (`src/components/ExpenseTrackerView.tsx`, `src/lib/expenses.ts`, `src/lib/expense-actions.ts`).
  - `/sites/[slug]/admin/reports/ar-aging` Accounts Receivable Aging Report (`v0.13.0`): date-filtered (`as_of`) unpaid balances categorized into clickable `Current`, `1–30 days`, `31–60 days`, and `60+ days` overdue brackets with visual aging distribution bar, searchable Overdue Bracket `Combobox`, and customer/invoice search (`src/components/ArAgingReportView.tsx`, `src/lib/reports.ts`).
  - `/sites/[slug]/admin/bank-accounts` Bank accounts (`v0.43.0`): the accounts and e-wallets expenses are paid from, last 4 digits only; admins manage, staff read. Feeds the optional "Paid from" picker in the expense form (`src/components/BankAccountsView.tsx`, `src/lib/bank-accounts.ts`, `src/lib/bank-account-actions.ts`). Gated by `expense_tracker`.
  - `/sites/[slug]/admin/reports/financials` Financial Reports — Sales, Expense & Net Income (`v0.14.0`): date-filtered Sales breakdown (AC Unit Sales vs. Servicing vs. Parts), Expense breakdown by category (`COGS & Parts`, `Fuel & Field Ops`, `Overhead`), and Profit & Loss statement (`Gross Sales - Total Expenses = Net Income`, profit margin %) with an interactive **Accrual Basis (Billed) vs. Cash Basis (Collected)** toggle (`src/components/FinancialReportsView.tsx`, `src/lib/reports.ts`).
  - `/sites/[slug]/admin/login` tenant admin login (with `?registered=1` banner, show/hide password, email preservation on failure)
  - `/sites/[slug]/admin` protected tenant admin command center dashboard (`v0.12.0`): operational & financial KPI cards (`Today's Scheduled Jobs`, `Pending Web Inquiries`, `Due / Overdue PMS (30d)`, `Outstanding AR Balance`, `Month Sales Billed`, `Month Collections`, `Month Expenses`, `Customers & AC Units`), live queues for today's jobs, pending web inquiries, and 30-day due PMS reminders, plus an interactive React-Leaflet + OpenStreetMap multi-pin map of geotagged customers (`src/components/TenantDashboardView.tsx`, `src/components/CustomerPinsMap.tsx`, `src/lib/dashboard.ts`).
  - `/super-admin/login` and `/super-admin` — ATech Super Admin Portal (`v0.3.0`): platform KPI metric cards (total businesses, 30-day registrations, pending approval queue quick-filter, active storefronts, tenant users), debounced search + searchable `Combobox` filters (status, plan, billing status), responsive desktop table / mobile card list, 1-click approve/reactivate, suspension modal with reason (immediately revokes tenant sessions), subscription plan/status/expiry modal, and pagination.
  - `/super-admin/revenue` — Super Admin Subscription Fee Profit Logs & Unpaid Client Ranking (`v0.16.0`): date-range and status-filtered subscription billing ledger (`src/components/SuperAdminRevenueView.tsx`), Profit Collected / Unpaid / Overdue / MRR KPI cards, Unpaid & Overdue Clients leaderboard ranked by owed balance and overdue duration, Subscription Fee Invoices with **Issue Subscription Bill** and idempotent **Record Subscription Payment** (`Cash`, `GCash`, `Bank Transfer`, `Card`, `Other`) modals, chronological **Payment Profit Logs**, and **Monthly Profit** breakdown.

## Shop admin sidebar (0.20.0)
- All signed-in shop admin pages live under `src/app/sites/[slug]/admin/(workspace)/`. Its `layout.tsx` checks the session, loads the plan's modules and wraps the page in `TenantAdminShell`. The `(workspace)` folder name is not part of any web address; `admin/login` stays outside it so the sign-in page has no sidebar.
- `src/lib/tenant-nav.ts` (`buildTenantNav`) lists the menu items and turns them into links for path or subdomain addresses. Items outside the plan show a lock; Storefront settings is for business admins only.
- `TenantAdminShell` holds the menu, the top bar (current page name, sign out, theme switch) and the phone menu. Pages render only their own content.

## Plain-language super admin screens (0.19.1)

- The super admin portal shows no internal codes or developer terms. Use the display helpers instead of raw keys:
  `BUSINESS_STATUS_LABELS`, `PLAN_NAMES`, `SUBSCRIPTION_STATUS_LABELS`, `planName`, `subscriptionStatusLabel` (`src/lib/super-admin/shared.ts`),
  `describeAuditAction` / `describeAuditEntity` (`src/lib/super-admin/audit.ts`) and `formatTimeZoneLabel` (`src/lib/format.ts`, "Manila time (GMT+8)").
- `Combobox` accepts `optionLabels` so a dropdown can show "Past due" while its value stays `past_due`.
- Not shown anywhere in the portal: site paths and handles (`/sites/...`, `@slug`), audit event keys, record numbers, request IDs, IP addresses, the role key, server versions, mail driver settings, build phases, or the setup command for administrator accounts.

## Subscription payment reminders (0.19.0)

- The **Due Soon** tab on `/super-admin/revenue` (`src/components/subscription-billing/SubscriptionDueSoonPanel.tsx`) lists open subscription bills due within the chosen window (3, 7, 14 or 30 days, `?due_days=`), fetched server-side with `fetchSubscriptionDueSoon` from `GET /v1/super-admin/subscription-reminders/due-soon`.
- "Send reminder" calls `sendSubscriptionReminderAction` (API: `POST /v1/super-admin/subscription-invoices/{id}/reminders`); "Remind all not reminded today" asks for confirmation and calls `sendDueSoonRemindersAction` (API: `POST /v1/super-admin/subscription-reminders/send-due-soon`). Both refresh the page so the last-reminder column updates.
- Emails are composed and sent by the API (SMTP in production, `.eml` files in development), and the API also runs the daily automatic reminders; see the api `SYSTEM_DOCS.md`. The panel shows a banner when the API is in development mail mode or has no email configured.

## Super admin code layout (0.18.0)

- `src/lib/super-admin/` holds the server-side super admin fetchers, one module per feature: `metrics.ts`, `businesses.ts`, `plans.ts`, `audit.ts`, `health.ts`, `billing.ts`, with shared unions and `apiFetchWithMeta` in `shared.ts`. Import from the feature module; `index.ts` re-exports everything for older callers and tests.
- Mutations stay in `src/lib/super-admin-actions.ts` (server actions).
- `src/components/subscription-billing/` holds the revenue page's dialogs: `SubscriptionBillModal` (issue a subscription bill, prefilled from the business's plan price) and `SubscriptionPaymentModal` (post a payment with a per-open Idempotency-Key), plus `labels.ts` (method/plan label maps, `BillableBusiness`, `addDaysIso`, `makeIdempotencyKey`). `SuperAdminRevenueView` only tracks which dialog is open and handles the success feedback and refresh.

## Plan module entitlements (0.17.0)
`src/lib/entitlements.ts` reads `modules` from `GET /v1/business`. Each module page (`inquiries`, `customers`, `customers/[id]`, `services`, `invoices`, `payments`, `expenses`, `bank-accounts`, `reports/ar-aging`, `reports/financials`) checks its module right after the session check and renders `ModuleLockedNotice` instead of loading data when the plan excludes it. The admin home marks those modules "Not in your plan". The API is the authority (403 `module_not_in_plan`); missing or unknown entries count as enabled so an older API never hides working features.

## Shop address rules sync

The API's `api/src/Registration/SlugPolicy.php` is the source of truth for shop addresses (3-40 characters, lowercase letters, numbers and single hyphens, 34 reserved names). This app keeps its own copy; `src/lib/slug-policy-sync.test.ts` fails if the copy drifts. Run it with the api repo checked out next to this one, or set `SLUG_POLICY_PATH`.

## User manuals

One page guides that open over the current screen (`ManualDialog`), never a separate route. Signed-in pages list them under the Guides button in the top bar (`GuidesMenu`) and on the Manual guide page in the sidebar, `/admin/manuals` (`ManualLibrary`), open to every plan and role. Both read `shop-manuals.ts`, which also names the manuals still to be written ("Coming soon"); swap the name for the manual when it is done; the sign in page has its own guide in the same spot. `FirstDayManual` is the setup checklist for a new shop. `PlansManual` lists what each plan adds; update it when the plan modules change. `BusinessDetailsManual` covers name, hours, contact details, address, timezone and currency. `DashboardManual` is a tour of the menu and dashboard, also opened by the "Dashboard guide" button beside the owner's name. `AfterSignUpManual` explains the pending, approved and suspended states. `SignInManual` covers signing in, lockouts, the theme and signing out; update it if the session, lockout or rate limit rules in `api/` change. Each red number in a screenshot matches a numbered step. When those screens change, update it and retake the screenshots (commands at the top of `scripts/capture-manuals.mjs`). Every picture has a dark twin (`-dark.webp`, same size) that shows in dark mode; the scripts take both. Keep `ManualDialog.tsx` in step with the copy in `marketing-site/`.

### Practice system and newer manuals

Manuals from "Coverage areas, rates and aircon catalog" onward live in `src/components/manuals/<id>.tsx`, with picture sizes in `<id>.json` and the picture script in `scripts/manuals/<id>.mjs`. Their pictures come from a practice system with made-up shops:

1. `node scripts/manuals/practice.mjs up` creates the throwaway database `atech_aircon_manuals` and fills it through the real API (needs the `api` folder beside this one, MySQL, and `PHP_BIN` if `php` is not on the path). Passwords are random and only kept in the system temp folder.
2. Build the app with `API_URL` and `NEXT_PUBLIC_API_URL` set to `http://localhost:8099/v1`.
3. `node scripts/capture-manuals.mjs <id>` takes the four pictures of each shot and writes the sizes. Lines starting with `CHECK` point at a number that is covered or cut off.
4. `node scripts/manuals/practice.mjs down` removes the database and files.

Super admins have their own list: `super-manuals.ts`, shown on `/super-admin/manuals` and under the Guides button of that portal.

| Manual | File | Update it when these change |
| --- | --- | --- |
| Coverage areas, rates and aircon catalog | `coverage-rates` | Storefront settings lists and their limits |
| Logo and brand colors | `logo-colors` | Branding fields, which plans have them |
| Page Builder | `page-builder` | `StorefrontBuilder` panels and buttons |
| AI page builder and custom code | `ai-builder` | AI and Code panels, AI limits |
| Web inquiries | `web-inquiries` | `InquiryQueueView`, inquiry statuses |
| Customer records | `customers` | `CustomerCrmView`, required customer fields |
| Map pins and directions | `map-pins` | `CustomerLocationMap`, the Navigate link |
| Aircon units | `aircon-units` | `CustomerUnitsModal`, `CustomerUnitsView` |
| Service records | `service-records` | `UnitServiceLogModal`, editing of saved records |
| Maintenance (PMS) due dates | `pms-due` | PMS filters and labels in `ServiceHistoryView` |
| Print a Service Report | `service-report` | `ServiceReportPrintPreview` |
| Maintenance quotations | `maintenance-quotes` | `QuotationsView`, the maintenance template |
| Repair quotations with photos | `repair-quotes` | `QuotationsView`, the repair template, photo limits |
| Print a quotation or turn it into an invoice | `quote-to-invoice` | `QuotationPrintPreview`, the To Invoice action |
| Job orders and invoices | `invoices` | the create form in `SalesInvoicingView` |
| Print or void an invoice | `print-void-invoice` | the details pop-up in `SalesInvoicingView`, `InvoicePrintPreview` |
| Payments | `payments` | `PostPaymentModal`, `ArPaymentLedgerView` |
| Expenses | `expenses` | the form in `ExpenseTrackerView` |
| Bank accounts | `bank-accounts` | `BankAccountsView` |
| Chart of accounts | `chart-of-accounts` | `ChartOfAccountsView` |
| Unpaid balances | `unpaid-balances` | `ArAgingReportView` |
| Sales and net income | `net-income` | `FinancialReportsView` |
| Book a service | `book-service` | `PublicInquiryForm`, the services block of the booking page |
| Overview and System Health | `overview-health` | `/super-admin`, `/super-admin/settings` |
| Approve or suspend a business | `approve-suspend` | the actions and pop-ups in the business list |
| Subscriptions and reminders | `subscriptions-reminders` | `/super-admin/subscriptions`, the Due Soon tab |
| Subscription bills, payments and revenue | `billing-revenue` | `/super-admin/revenue` |
| Edit a plan | `edit-plan` | `/super-admin/plans` |
| Activity log | `activity-log` | `/super-admin/audit-logs` |
<!-- new manuals go above this line -->
