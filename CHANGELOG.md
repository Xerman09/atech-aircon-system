# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning follows [SemVer](https://semver.org/).

## [0.82.2] - 2026-12-25
### Fixed
- Booking form browser test: no longer types into City, which became a searchable list, and now also opens the How to book guide.

## [0.82.1] - 2026-12-25
### Changed
- `ISSUES.md`: recorded an occasional React error 418 on a freshly started server.

## [0.82.0] - 2026-12-25
### Added
- "Activity log" manual: 5 numbered steps for the ATech team on finding who did what.

## [0.81.0] - 2026-12-25
### Added
- "Edit a plan" manual: 8 numbered steps for the ATech team on changing the price, limits and features of a plan.

## [0.80.0] - 2026-12-25
### Added
- "Subscription bills, payments and revenue" manual: 15 numbered steps for the ATech team on issuing bills, recording payments and reading the totals.

## [0.79.0] - 2026-12-25
### Added
- "Subscriptions and reminders" manual: 11 numbered steps for the ATech team on changing a plan and reminding shops of bills almost due.

## [0.78.0] - 2026-12-25
### Added
- "Approve or suspend a business" manual: 8 numbered steps for the ATech team on checking, approving, suspending and reactivating a shop.

## [0.77.0] - 2026-12-25
### Added
- "Overview and System Health" manual: 10 numbered steps for the ATech team on the daily platform check.

## [0.76.0] - 2026-12-25
### Added
- "Book a service" manual: 9 numbered steps for customers on sending a booking request. Opens from the new How to book button on the booking form of every shop.

## [0.75.0] - 2026-12-25
### Added
- "Sales and net income" manual: 10 numbered steps on reading the sales, expense and net income report.

## [0.74.0] - 2026-12-25
### Added
- "Unpaid balances" manual: 7 numbered steps on reading the aging report.

## [0.73.0] - 2026-12-25
### Added
- "Chart of accounts" manual: 10 numbered steps on finding, adding and turning off accounts.

## [0.72.0] - 2026-12-25
### Added
- "Bank accounts" manual: 9 numbered steps on adding, editing and removing the accounts a shop pays from.

## [0.71.0] - 2026-12-25
### Added
- "Expenses" manual: 11 numbered steps on recording an expense with its receipt.

## [0.70.0] - 2026-12-25
### Added
- "Payments" manual: 10 numbered steps on posting full and partial payments.

## [0.69.0] - 2026-12-25
### Added
- "Print or void an invoice" manual: 5 numbered steps on printing, issuing and voiding a bill.

## [0.68.0] - 2026-12-25
### Added
- "Job orders and invoices" manual: 12 numbered steps on billing aircon sales, servicing and parts.

## [0.67.0] - 2026-12-25
### Added
- "Print a quotation or turn it into an invoice" manual: 5 numbered steps on printing a quotation, recording the answer and making the invoice.

## [0.66.0] - 2026-12-25
### Added
- "Repair quotations with photos" manual: 8 numbered steps on quoting a repair with photos of the damage.

## [0.65.0] - 2026-12-25
### Added
- "Maintenance quotations" manual: 12 numbered steps on making a cleaning or maintenance quotation from the ready-made form.

## [0.64.0] - 2026-12-25
### Added
- "Print a Service Report" manual: 8 numbered steps on checking, printing and signing the report.

## [0.63.0] - 2026-12-25
### Added
- "Maintenance (PMS) due dates" manual: 7 numbered steps on setting the next maintenance date and finding units that are due or late.

## [0.62.0] - 2026-12-25
### Added
- "Service records" manual: 10 numbered steps on logging a service, from the date to the remarks.

## [0.61.0] - 2026-12-25
### Added
- "Aircon units" manual: 12 numbered steps on adding, editing and removing a customer's units.

## [0.60.0] - 2026-12-25
### Added
- "Map pins and directions" manual: 9 numbered steps on pinning a customer and opening directions in Google Maps.

## [0.59.0] - 2026-12-25
### Added
- "Customer records" manual: 12 numbered steps on adding, finding and editing customers.

## [0.58.0] - 2026-12-25
### Added
- "Web inquiries" manual: 8 numbered steps on answering requests from the booking page and turning them into customers.

## [0.57.0] - 2026-12-25
### Added
- "AI page builder and custom code" manual: 11 numbered steps on describing a page, checking what AI made, publishing it and adding CSS.

## [0.56.0] - 2026-12-25
### Added
- "Page Builder" manual: 11 numbered steps on adding, editing, ordering and publishing blocks.

## [0.55.0] - 2026-12-25
### Added
- "Logo and brand colors" manual: 6 numbered steps on uploading a logo, choosing two colors and checking the preview.

## [0.54.0] - 2026-12-25
### Added
- "Coverage areas, rates and aircon catalog" manual: 13 numbered steps on cities and barangays, service prices and the units for sale.

## [0.53.1] - 2026-12-25
### Changed
- Manual pictures: the camera script photographs two manuals at a time, waits longer on a busy computer, and can number parts of pop-ups and tables.

## [0.53.0] - 2026-12-25
### Added
- **Manual guide** page in the super admin portal, listing its manuals by topic. Each one is marked "Coming soon" until it is written.
- "For your customers" group on the shop Manual guide page.
- Practice system for manual pictures (`scripts/manuals/`): a throwaway database with made-up shops, so pictures show the real app without real customer data.
### Changed
- The Guides list scrolls when it is taller than the screen.

## [0.52.0] - 2026-12-25
### Added
- "Business details, hours and currency" manual: 10 numbered steps on the shop's name, hours, contact details, address, timezone and currency, and what happens when the currency changes.

## [0.51.0] - 2026-12-25
### Added
- "Plans and locked pages" manual: 9 numbered notes on padlocks, locked pages and the plan-only parts of Storefront settings, plus what each plan adds and how to change plans.

## [0.50.0] - 2026-12-25
### Added
- **Manual guide** page in the sidebar, for every plan and role. It lists all shop manuals by topic, opens the finished ones in place and marks the rest "Coming soon".
- "First-day checklist" manual: 12 numbered steps to fill in the booking page, test it and add the first customers.
### Fixed
- Shops on the Free and Starter plans could not save Storefront settings at all. The form always sent the default brand colors, which those plans are not allowed to change. Colors are now sent only when the owner changes them.

## [0.49.0] - 2026-12-25
### Added
- User manual pictures now match the theme: dark screenshots in dark mode, light ones in light mode.

## [0.48.0] - 2026-12-25
### Added
- "Dashboard guide" button beside the name on the dashboard, which opens the menu and dashboard manual directly.

## [0.47.0] - 2026-12-25
### Added
- "Menu and dashboard" manual, first in the Guides list: five numbered screenshots covering the menu, number cards, daily lists and customer map.
### Fixed
- Overdue labels, error messages and warnings on seven screens now show in red. They used a `danger` color that was never defined, so they looked like plain text.
- Customer rows under the dashboard map no longer run past the edge of the card on phones.

## [0.46.1] - 2026-12-25
### Fixed
- The Guides button was hard to notice: it now has an accent colored outline and label, and keeps its label on phones instead of showing only an icon.

## [0.46.0] - 2026-12-25
### Changed
- Manuals moved to one "Guides" button in the shop admin top bar, on every page, instead of a button under the dashboard welcome message. The sign in page shows its guide in the same top right spot.

## [0.45.0] - 2026-12-25
### Added
- "Sign in guide" on the shop sign in page: a one page manual with numbered screenshots for signing in, lockouts, the profile menu, the theme and signing out (8 steps).
### Changed
- `scripts/capture-manuals.mjs` (was `capture-after-sign-up-manual.mjs`) retakes the pictures for every shop manual, or only the ones named.

## [0.44.0] - 2026-12-25
### Added
- "After sign-up guide" on the shop dashboard: a one page manual with numbered screenshots covering the pending, approved and suspended states (7 steps, phone width pictures on phones).
- `ManualDialog`, the same in-place manual window the marketing site uses.
- `scripts/capture-after-sign-up-manual.mjs` retakes the screenshots with made-up data and no database.

## [0.43.0] - 2026-12-25
### Added
- **Bank accounts (`/sites/[slug]/admin/bank-accounts`, `BankAccountsView.tsx`, `bank-accounts.ts`, `bank-account-actions.ts`):**
  - Admins add, edit, deactivate, and remove the bank accounts and e-wallets the business pays from; staff see them read-only. Only the last 4 digits of the account number are collected.
  - Part of the expense tracker module, listed under Money in the sidebar.
- **"Paid from" on expenses (`ExpenseTrackerView.tsx`):** optional searchable picker of active bank accounts, shown in the expense table. An expense keeps its account after that account is deactivated or removed.
- Requires API `0.41.0` (migration `016`).
### Fixed
- `e2e/expense-tracker.spec.ts` registered its shop with an ignored `subscription_plan` field, so it ran on the Free plan, where expenses are locked. It now sends `plan: "pro"`.

## [0.42.0] - 2026-12-24
### Added
- Cloudflare Turnstile human check on the public booking form (`Turnstile.tsx`, `bot_token`), required by the API in production. A failed attempt always asks for a fresh check.
- Production builds on Vercel stop when required settings are missing, instead of falling back to `localhost` (`next.config.ts`).
- `VERCEL.md` setup guide.
### Fixed
- "Use my current location" now passes the visitor address in the header the API trusts (`X-Client-IP`).

## [0.41.0] - 2026-12-14
### Added
- **Image Upload Dropzone with Live Thumbnail Previews (`ImageUploadPreview.tsx`):**
  - Created reusable `ImageUploadPreview` dropzone with drag-and-drop, instant thumbnail previews, file size badges, per-image remove buttons, and automatic object URL cleanup.
  - Applied to Quotation inspection/damage photo uploads (`QuotationsView.tsx`, `CustomerUnitsModal.tsx`) and Expense supplier receipt uploads (`ExpenseTrackerView.tsx`).
  - Added unit tests in `src/components/ui/ImageUploadPreview.test.tsx`.

## [0.40.0] - 2026-12-14
### Added
- **Printable Aircon Service Report & Service Charge Invoice (`ServiceReportPrintPreview.tsx`, `InvoicePrintPreview.tsx`, `amount-words.ts`):**
  - Added printable **Service Report** preview (client/unit metadata grid, interactive Works Performed checklist, Unit Condition after service, Notes/Recommendations, Service Result, Technician & Client Acknowledgment signatures) wired into both the Customer Workspace modal (`Services Done` tab) and the `Service History & PMS` page.
  - Added printable **Service Charge Invoice** preview (Invoice No. / Date Issued / Payment Due / Bill To / Billing Address, numbered `01, 02...` service & charge rows, automatic **Amount in Words** conversion via `amountToWords()`, Payment Method checkboxes, Subtotal/Discount/Tax/Total Due, customer Payment Terms, Remarks, and Prepared By / Received By signature blocks) wired into `SalesInvoicingView.tsx`.
  - Added unit tests in `src/lib/amount-words.test.ts`.

## [0.39.0] - 2026-12-14
### Added
- **Customer Payment Terms (`CustomerCrmView.tsx`, `crm.ts`, `crm-actions.ts`):**
  - Added searchable **Payment Terms** dropdown (`Upon Completion / COD`, `Net 7 Days`, `Net 15 Days`, `Net 30 Days`, `Net 45 Days`, `Net 60 Days`, `50% Downpayment, 50% Upon Completion`) to the Register / Edit Customer modal and displayed each customer's payment terms on their card.

## [0.38.0] - 2026-12-14
### Added
- **Repair Quotation Template & Inspection/Damage Photo Attachments (`QuotationsView.tsx`, `CustomerUnitsModal.tsx`, `QuotationPrintPreview.tsx`, `/api/quotations/[id]/attachments/[filename]`):**
  - Added **Repair Template** (`AC_REPAIR_QUOTE_TEMPLATE` — `REPAIR OF AIRCONDITIONING UNIT`, `REPAIR & REPLACEMENT` table, Terms & Conditions) alongside **Maintenance Template** in both the Quotations workspace and Customer Workspace modal.
  - Added multi-photo **Inspection / Damage Photo** upload (JPEG/PNG/WebP `<= 5MB`) with optional captions, authenticated BFF image proxy, thumbnail management, and embedded photo gallery inside the formal printable quotation preview.

## [0.37.0] - 2026-12-14
### Added
- **In-Modal Log Service & Create Quotation (`CustomerUnitsModal.tsx`, `quotation-actions.ts`):**
  - Expanded the customer pop-up modal into a 3-tab Customer Workspace (**AC Units**, **Services Done**, **Quotations**).
  - Added inline **Log Service** form (with 1-click **Log Service** button per AC unit as well as in the Services tab) so staff/admins can record cleaning, repair, installation, freon, and PMS schedules without leaving the Customers page.
  - Added **Quotations** tab with inline **Create Quotation** (pre-filled with the customer's name, full address, and the AC Maintenance template), **Preview / Print PDF**, and 1-click **To Invoice** conversion.

## [0.36.0] - 2026-12-14
### Added
- **AC Maintenance Quotations module (`/admin/quotations`):**
  - Added **Quotations** sidebar item under **Money** in `tenant-nav.ts` & `TenantAdminShell.tsx`.
  - Added `src/lib/quotations.ts`, `src/lib/quotation-actions.ts`, `src/components/QuotationsView.tsx`, `src/components/QuotationPrintPreview.tsx`, `src/components/QuotationsView.test.tsx`, and `src/app/sites/[slug]/admin/(workspace)/quotations/page.tsx`.
  - Includes pre-loaded **Office Airconditioning Maintenance** template (Cleaning Rate table, Service Rate schedule, Inclusions, Terms & Conditions, Signatory), formal letterhead **Print / Save as PDF** preview, and 1-click **Convert to Invoice**.

## [0.35.0] - 2026-12-14
### Added
- **Customer Services Done tab inside AC Units Modal (`CustomerUnitsModal.tsx`, `services.ts`, `service-actions.ts`):**
  - Added **AC Units (N)** and **Services Done (N)** tabs inside the customer pop-up modal so admins/staff can view every service performed for that customer (service type, status, date, AC unit/room, technician, parts & freon used, remarks, and next PMS due date) right alongside their AC units.

## [0.34.0] - 2026-12-14
### Added
- **Customer AC Units Pop-up Modal (`CustomerUnitsModal.tsx`, `CustomerCrmView.tsx`, `unit-actions.ts`):**
  - Clicking **Manage AC Units (N)** on a customer card now opens an interactive pop-up modal displaying all registered AC units for that customer (brand, model, type, HP, inverter status, serial number, room location, install date, service count, last service date, and next PMS due date).
  - Supports inline **Add AC Unit** and **Edit** forms right inside the modal with automatic list & counter refresh, plus a quick link to open the full AC registry & service history page.

## [0.33.1] - 2026-12-14
### Fixed
- **Subdomain PSGC Address & GPS Reverse-Geocode Fix (`proxy.ts`, `routing.ts`, `geo.ts`, `/api/geo/reverse`):**
  - Excluded `/ph-address/*` and `.json` static assets from `proxy.ts` rewriting and passed `/api/*` and `/ph-address/*` through untouched in `resolveProxyDecision()` so subdomain hosts (`{slug}.localhost` / `{slug}.aircon.atech.com`) load PSGC province/city/barangay JSON files instead of 404ing.
  - Added same-origin BFF route `/api/geo/reverse` and switched `reverseGeocode()` in `src/lib/geo.ts` to call it, eliminating cross-origin CORS failures on local HTTP subdomains (`http://{slug}.localhost:3012`).

## [0.33.0] - 2026-12-14
### Added
- **Expense Chart of Accounts & Payment Method selection (`ExpenseTrackerView.tsx`, `expenses/page.tsx`):**
  - Added searchable **Chart of Accounts (GL Account)** dropdown to the Record / Edit Expense modal (prioritizing COGS and Operating Expense GL accounts) and displayed linked GL codes/names in the expenses ledger table.
  - Expanded **Payment Method Used** options with **Maya** and **Check** (alongside Cash, GCash, Bank Transfer, Credit Card, and Other), added a dedicated **Payment Method** column in the expenses table, and added a searchable Payment Method filter.

## [0.32.0] - 2026-12-14
### Added
- **Chart of Accounts (Aircon Business GL) module (`/admin/chart-of-accounts`):**
  - Added `chart_of_accounts` entitlement and **Chart of accounts** sidebar item under **Money** in `tenant-nav.ts` & `TenantAdminShell.tsx`.
  - Added `src/lib/coa.ts`, `src/lib/coa-actions.ts`, `src/components/ChartOfAccountsView.tsx`, `src/components/ChartOfAccountsView.test.tsx`, and `src/app/sites/[slug]/admin/(workspace)/chart-of-accounts/page.tsx` with category KPI cards, search & category filters, Add/Edit GL modal, and Sync Aircon Defaults.

## [0.31.0] - 2026-12-14
### Added
- **Person vs. Company Customer Type toggle (`CustomerCrmView.tsx`):** Replaced the combined `Full Name / Company` field with a **Person / Company** button switcher. Selecting **Person** shows `Full Name *`; selecting **Company** shows `Company Name *` and `Contact Person (optional)`, persisted via `customer_type` and `company_name`.

## [0.30.0] - 2026-12-14
### Added
- **Cascading Philippine PSGC Address Selector (`PhAddressFields.tsx`) across all address forms:**
  - Synced static PSGC dataset (`public/ph-address/`) and ported `src/lib/ph-address.ts` and `src/lib/geo.ts` from `marketing-site/`.
  - Replaced plain text Province/City/Barangay inputs with searchable cascading **Province / Metro Manila → City / Municipality → Barangay** dropdowns (plus auto-filled Postal Code and **"Use my current location"** GPS lookup) in `CustomerCrmView.tsx` (also pins the OpenStreetMap marker), `StorefrontSettingsForm.tsx`, and `PublicInquiryForm.tsx`.
  - Added unit tests in `src/components/ui/PhAddressFields.test.tsx`.

## [0.29.1] - 2026-12-14
### Fixed
- Fixed top/bottom clipping in the **Register New Customer** modal (`CustomerCrmView.tsx`) by using a `max-h-[88dvh]` flex container with a fixed header, independently scrollable form & OpenStreetMap body, and sticky footer action bar.

## [0.29.0] - 2026-12-14
### Added
- **AI Visual Design & Color Palette Transformation (`ai-storefront-generator.ts`, `ai-storefront-action.ts`, `StorefrontBuilder.tsx`):** AI storefront generation now also updates brand `primaryColor` & `accentColor` (reacting to style presets and color keywords in the prompt like emerald, indigo, crimson, amber, teal, or obsidian) plus visual design CSS (card corners, button shape, typography), with an **"Also update brand colors & visual design"** toggle and generated color swatch preview.

## [0.28.0] - 2026-12-14
### Added
- Desktop **Hide / Show sidebar** toggle button (`PanelLeftClose` / `PanelLeftOpen`) in both `TenantAdminShell` and `SuperAdminShell` top navigation bars so users can collapse the sidebar for a full-width workspace.

## [0.27.0] - 2026-12-14
### Added
- **Enterprise AI Storefront Builder (`ai_storefront_builder`):**
  - Added `src/lib/ai-storefront-generator.ts` (smart zero-config HVAC storefront synthesizer + prompt ideas & style presets) and `src/lib/ai-storefront-action.ts` (server action enforcing `business_admin` + `ai_storefront_builder` Enterprise entitlement, with automatic Google Gemini `gemini-2.5-flash` upgrade when `GEMINI_API_KEY` is configured).
  - Added the **AI** tab in `StorefrontBuilder.tsx` (shows an **Enterprise Tier Exclusive** gate on Free/Starter/Pro/Studio; generates and applies a full multi-section storefront + custom CSS directly onto the website canvas on Enterprise).

## [0.26.0] - 2026-12-14
### Added
- **Custom HTML / CSS Block & Code Editor (`Studio` / `Enterprise`):**
  - Added `custom_html` block type in `src/lib/storefront-blocks.ts` with live sanitized HTML + scoped CSS rendering in `CustomStorefrontBlock.tsx`, `StorefrontLivePreview.tsx`, and the public storefront (`src/app/sites/[slug]/page.tsx`).
  - Added `src/lib/storefront-sanitize.ts` (matching the PHP sanitizer to strip `<script>`, embedded tags, `on*=` event handlers, `javascript:`, `@import`, and `</style>`).
  - Added the **Code** tab in `StorefrontBuilder.tsx` with a live **Additional CSS** editor (`storefront_custom_css`) and a **Page Layout JSON** editor with live validation.

## [0.25.1] - 2026-12-14
### Fixed
- **Reliable HTML5 Drag & Drop on the Website Canvas & Layers:**
  - Disabled native image dragging (`draggable={false}`) on hero and service photos so dragging a section never accidentally drags an image.
  - Added top/bottom half drop-zone detection with visible **"Drop above" / "Drop below"** indicator bars, dragged-section dimming, `dataTransfer` fallback (`palette:<type>` / `block:<index>`), and input/textarea drag guards so inline text editing never conflicts with section dragging.
  - Enabled drag-and-drop reordering in the **Layers** sidebar tab and added automated HTML5 drag-and-drop tests in `StorefrontBuilder.test.tsx`.

## [0.25.0] - 2026-12-14
### Changed
- **Full-Fidelity Actual Website Canvas (`StorefrontLivePreview.tsx` & `StorefrontBuilder.tsx`):**
  - Replaced the compact preview cards with the exact public website layout—including the real top utility bar, sticky storefront header, photo-led hero (`/images/hero-ac-service.jpg` + unit types strip + shop readiness card), real photo-backed Core Services / Service Rates cards, AC Unit Catalog, About & Coverage Areas, Direct Shop Booking section, custom blocks, and real footer.
  - Switched `StorefrontBuilder` to an Elementor-style layout with a sticky left sidebar (**Elements**, **Edit**, **Layers**) and the **actual full-width website canvas** on the right, plus a **Clean Preview** toggle and **Desktop / Tablet / Mobile** viewport controls.

## [0.24.0] - 2026-12-14
### Added
- **Direct WYSIWYG Inline Editing in `StorefrontLivePreview.tsx`:** click any section right inside the live storefront preview to edit headings, badges, body copy, CTA button labels, tone pills, and FAQ Q&As in place, drag sections directly on the live preview to reorder, or use the floating section toolbar (Move Up/Down, `+ Add block below` inserter, Duplicate, Hide, Remove).

## [0.23.0] - 2026-12-14
### Added
- **Real-time Storefront Output Preview (`src/components/StorefrontLivePreview.tsx`):** renders the actual storefront header, hero, service rates/core services, AC unit catalog, coverage areas, inquiry form, and custom blocks live as you drag, edit, or toggle sections.
- **View Mode & Viewport Switchers in `StorefrontBuilder.tsx`:** switch between **Editor + Preview**, **Blocks Only**, and **Full Preview**, test **Desktop / Tablet / Mobile** layouts, click any section inside the preview to select it in the Block Inspector, and see an **Unsaved changes** indicator before publishing.

## [0.22.0] - 2026-12-14
### Added
- **Studio tier & WordPress-style Drag & Drop Storefront Builder:**
  - Added `storefront_builder` entitlement and `studio` subscription plan support across `entitlements.ts`, `super-admin/shared.ts`, `SuperAdminDashboard.tsx`, and `api.ts`.
  - Added `src/lib/storefront-blocks.ts` block model, `src/components/StorefrontBuilder.tsx` 3-pane visual block editor (drag-and-drop reordering, block library, live visual mini-previews, block inspector for Promo Banner, Rich Text, FAQ, CTA Callout, and built-in section heading overrides/visibility), and `src/components/StorefrontBuilder.test.tsx`.
  - Integrated the **Page Builder (Drag & Drop)** tab into `StorefrontSettingsForm.tsx` (unlocked on Studio & Enterprise; shows upgrade gate on lower tiers).
  - Updated public storefront (`src/app/sites/[slug]/page.tsx`) and added `src/components/CustomStorefrontBlock.tsx` to render custom block order, hidden sections, and custom blocks live.

## [0.21.0] - 2026-12-14
### Added
- Top-bar profile dropdown (`src/components/ProfileMenu.tsx`) with user initials avatar, name, role badge, and a dropdown list of action buttons (quick links, light/dark theme toggle, and sign out). Closes on Escape, outside click, or item selection.
- Unit tests in `src/components/ProfileMenu.test.tsx` and dropdown coverage in `src/components/TenantAdminShell.test.tsx`.

### Changed
- Replaced the standalone Sign out and Theme toggle buttons in `TenantAdminShell` and `SuperAdminShell` top navigation bars with `ProfileMenu`.

## [0.20.0] - 2026-12-11
### Added
- Shop admin sidebar (`src/components/TenantAdminShell.tsx`). Every shop admin page now shares one menu, grouped as Overview, Customers, Money, Reports and Settings, plus a "View booking page" link and a card showing who is signed in. The current page is highlighted and named in the top bar. On phones the menu opens from a button and closes with Escape, a tap outside it, or after choosing a page. Pages outside the shop's plan show a lock. Staff do not see Storefront settings.
- `src/lib/tenant-nav.ts` builds the menu from the shop's plan and the user's role.
- `src/app/sites/[slug]/admin/(workspace)/layout.tsx` wraps all signed-in shop admin pages in the sidebar. The `(workspace)` folder does not change any web address; the sign-in page stays outside it.
- 6 tests in `src/components/TenantAdminShell.test.tsx`. 91 tests passing.

### Changed
- Removed the separate header and button row from each shop admin page; the sidebar replaces them. The customer detail page has an "All customers" link back to the list.

## [0.19.3] - 2026-12-11
### Added
- `src/lib/slug-policy-sync.test.ts` checks that this app's shop-address rules match the API's `SlugPolicy.php`: the same reserved names, the same 3-40 character limit and the same allowed characters. It reads `../api/src/Registration/SlugPolicy.php` (or `SLUG_POLICY_PATH`) and is skipped when the api checkout is not next to this one. A mismatch could otherwise make a registered shop's subdomain show "not found". 85 tests passing.

## [0.19.2] - 2026-12-08
### Fixed
- Super admin login page now shows "Manila time (GMT+8)" instead of the raw time zone identifier "Asia/Manila (UTC+8)".

## [0.19.1] - 2026-12-06
### Changed
- **Super admin portal uses plain language throughout:**
  - The sidebar card shows "Platform administrator" instead of the role key. The top bar shows "Manila time (GMT+8)" instead of the time zone identifier.
  - **Activity Log** (formerly Audit Logs) shows readable activity names such as "Signed in" and "Payment reminder emailed", and the "Activity" filter uses the same names. It no longer shows record numbers, request IDs, IP addresses or site paths.
  - **System Health** shows "All systems working", business records and file upload status, platform time, activity totals and your account. It no longer shows the API or PHP version, the environment name, the database engine or session-token wording.
  - **Business lists** no longer show `/sites/...` paths. Plan and billing status show as names ("Pro", "Free trial", "Past due") in badges, dropdowns and filters. The details dialog shows "Manila time (GMT+8) · Philippine peso".
  - **Plans** no longer show build phase tags. "Wildcard subdomain" and "path routing" now read "Own web address" and "Shared web address", and the edit dialog fields are reworded.
  - **Revenue** no longer shows `@shop-handle` lines or raw plan and status keys. "MRR" is now "Expected Monthly Fees". The bill picker adds a shop's web name only when two shops share a name.
  - **Due Soon** shows test-mode and email-not-set-up notices in plain words, with no server paths or settings names. A failed attempt no longer shows the raw mail server error.
  - **Super admin login page** wording no longer mentions the role key, HttpOnly, control plane or the command-line setup command.
- Tests updated, and new checks confirm that raw codes, request IDs and IP addresses stay off screen. 82 passing.

## [0.19.0] - 2026-12-06
### Added
- **Due Soon tab on `/super-admin/revenue`:** lists every open subscription bill due from today through a selectable window (next 3, 7, 14 or 30 days; `?due_days=` in the URL opens the tab directly). Each row shows the business, who the reminder goes to (active admins and the business contact email), the bill, a due badge (Due today / Due tomorrow / In N days), balance, and the last reminder sent or a failed attempt.
- **Payment reminder emails:** "Send reminder" per bill ("Send again" once reminded today) and "Remind all not reminded today" behind a confirmation dialog. Success and failure messages name the bill and recipients; shops without an email on file are flagged and cannot be sent to. A banner explains when the API is in development mail mode (emails saved as files) or has no email configured.
- `src/lib/super-admin/reminders.ts` (types, `fetchSubscriptionDueSoon`, `parseDueSoonDays`, `remindedToday`) and server actions `sendSubscriptionReminderAction` / `sendDueSoonRemindersAction` (pairs with api 0.24.0).
- Tests: `SubscriptionDueSoonPanel.test.tsx` (12) and a Due Soon tab test in `SuperAdminRevenueView.test.tsx`; 82 passing.

## [0.18.0] - 2026-12-04
### Changed
- Split `src/lib/super-admin.ts` into per-feature modules under `src/lib/super-admin/`: `shared.ts` (status/plan unions, `apiFetchWithMeta`), `metrics.ts`, `businesses.ts`, `plans.ts`, `audit.ts`, `health.ts`, `billing.ts`, plus an `index.ts` barrel that re-exports all 29 public types and fetchers. Pages and components now import the specific module; `@/lib/super-admin` still resolves for existing callers.
- Split `SuperAdminRevenueView.tsx` (1,541 to ~1,060 lines): the **Issue Subscription Bill** and **Record Subscription Payment** dialogs moved to `src/components/subscription-billing/SubscriptionBillModal.tsx` and `SubscriptionPaymentModal.tsx`, with shared label maps and helpers in `subscription-billing/labels.ts`. Each dialog owns its form state and resets on every open; the payment dialog keeps one Idempotency-Key per open so a retried submit replays instead of double-posting. No visible UI change.
### Added
- `subscription-billing/SubscriptionModals.test.tsx` (8 tests: prefill, Escape-to-close, bill submit payload, over-balance guard, idempotency-key reuse on retry); 69 tests passing.

## [0.17.0] - 2026-12-03
### Added
- Plan module entitlements in the tenant admin: `src/lib/entitlements.ts`, `ModuleLockedNotice`, per-page gating for inquiries, customers, AC units, service history, invoicing, payments, expenses and reports, and "Not in your plan" badges on the admin home (pairs with api 0.23.0 enforcement).
- `TenantBusiness.modules` type.
- `entitlements.test.ts` (5 tests; 61 passing).

## [0.16.0] - 2026-12-02
### Added
- **Super Admin Subscription Fee Profit Logs & Unpaid Clients (`/super-admin/revenue`):**
  - Added `src/app/super-admin/(portal)/revenue/page.tsx` and `src/components/SuperAdminRevenueView.tsx` with Profit Collected, Unpaid Client Balances, Overdue Past-Due Balances, and MRR KPI summary cards.
  - Added date-range filters (`Date From`, `Date To`), searchable `Combobox` status filter, debounced search, **Unpaid & Overdue Clients** ranking tab, **Subscription Bills** tab, chronological **Payment Profit Logs** tab, and **Monthly Profit** breakdown bars.
  - Added **Issue Subscription Bill** and idempotent **Record Subscription Payment** (`GCash`, `Bank Transfer`, `Cash`, `Card`, `Other`) modals backed by `createSubscriptionInvoiceAction` and `postSubscriptionPaymentAction`.
  - Wired **Revenue & Unpaid** link into `SuperAdminShell.tsx`, added unit tests (`SuperAdminRevenueView.test.tsx`, `SuperAdminShell.test.tsx`), and extended `e2e/super-admin.spec.ts`.

## [0.15.1] - 2026-12-01
### Added
- Accessible **Remember me for 30 days** option across `/super-admin/login` and `/sites/[slug]/admin/login` (`src/components/LoginForm.tsx`, `src/lib/auth-actions.ts`, `src/lib/session.ts`):
  - Leaves checkbox unticked by default; when unchecked, issues a browser-session `httpOnly` cookie paired with a 12-hour API token; when checked, forwards `remember_me: true` and stores a persistent 30-day `httpOnly` cookie.
  - Added unit and E2E verification in `src/components/LoginForm.test.tsx` and `e2e/routing-auth.spec.ts`.

## [0.15.0] - 2026-12-01
### Added
- **Phase S6 — Platform Audit Logs & System Health Modules (`/super-admin/audit-logs`, `/super-admin/settings`):**
  - Added `/super-admin/audit-logs` (`src/components/SuperAdminAuditLogsView.tsx`, `SuperAdminAuditLogsView.test.tsx`) featuring debounced event search, searchable `Combobox` action filter, correlation request IDs, and timezone-aware timestamps (`formatDateTime`).
  - Added `/super-admin/settings` displaying live API runtime checks (`Database Engine`, `Storage & Uploads`, `PHP` & `API` versions), operational counters, and current `super_admin` session telemetry.
  - Promoted **Audit Logs** and **System Health** to live routes under **Platform & Security** in `SuperAdminShell.tsx` and extended `e2e/super-admin.spec.ts` across all new routes.

## [0.14.8] - 2026-12-01
### Added
- **Phase S5 — Plans & Module Entitlements Manager (`/super-admin/plans`, `src/components/SuperAdminPlansView.tsx`):**
  - Added interactive `/super-admin/plans` page backed by `GET/PATCH /v1/super-admin/plans`: displays tier summary cards (`Free`, `Starter`, `Pro`, `Enterprise`), live shop counts, unpublished/PHP pricing (`formatMoney`), user seat caps, and branding/subdomain flags.
  - Added an interactive 11-module entitlement toggle matrix (desktop table + responsive mobile cards) and tier configuration modal (`updatePlanDefinitionAction`), activated **Plans & Modules** in `SuperAdminShell.tsx`, and added Vitest coverage in `src/components/SuperAdminPlansView.test.tsx`.

## [0.14.7] - 2026-12-01
### Added
- **Phase S4 — Overview, Registered Businesses Directory & Subscriptions Pages (`src/app/super-admin/(portal)/businesses/page.tsx`, `src/app/super-admin/(portal)/subscriptions/page.tsx`):**
  - Added dedicated `/super-admin/businesses` directory with account status filter tabs (`All`, `Pending`, `Active`, `Suspended`, `Closed`) and `/super-admin/subscriptions` billing console with tier count cards (`Free`, `Starter`, `Pro`, `Enterprise`) and billing status tabs.
  - Added `Business Profile` inspection modal (`Details`) and configurable `basePath`/`showMetrics` support inside `SuperAdminDashboard.tsx`.
  - Wired `Registered Businesses`, `Pending Approvals`, and `Subscriptions` live routes inside `SuperAdminShell.tsx` and cross-route cache revalidation in `super-admin-actions.ts`.

## [0.14.6] - 2026-12-01
### Added
- **Phase S2 — Super Admin App Shell, Fixed Sidebar & Top Navigation Bar (`src/components/SuperAdminShell.tsx`, `src/app/super-admin/(portal)/layout.tsx`, `src/app/super-admin/(portal)/page.tsx`):**
  - Added `SuperAdminShell` with a fixed `w-64` desktop sidebar (`Overview`, `Pending Approvals` with live pending badge, `Active Businesses`, `Billing Watchlist`, scheduled `Plans & Modules` / `Audit Logs` / `System Health` roadmap slots, and public directory links), mobile slide-over drawer with `Escape` and backdrop dismissal, and a sticky top navbar showing active route context, user timezone pill, `SignOutButton`, and `ThemeToggle`.
  - Moved `/super-admin` into the `(portal)` route group layout protected by `requireSuperAdminSession()` inside `<Suspense>` (leaving `/super-admin/login` unnested) and added unit tests in `src/components/SuperAdminShell.test.tsx`.

## [0.14.5] - 2026-12-01
### Changed
- **Phase S1 — Super Admin Login UI Redesign (`src/app/super-admin/login/page.tsx`):**
  - Replaced the single-card auth page with an architectural two-column split layout combining a primary governance & security posture panel (role-locked access, HttpOnly audit chain, root-domain isolation, `Asia/Manila` / RA 10173 indicators) and the hardened sign-in form.
  - Added mobile-first ordering (`order-1 lg:order-2`) so sign-in inputs appear immediately above the fold on narrow screens while preserving desktop left-to-right visual hierarchy, plus header Control Plane badge, redirect notice banner, and CLI provisioning guidance.

## [0.14.4] - 2026-12-01
### Changed
- Redesigned the customizable client storefront landing page (`/sites/[slug]`, `src/app/sites/[slug]/page.tsx`) with conversion-focused, photography-led HVAC contractor craft styled dynamically via the tenant's `primary_color`, `accent_color`, and `logo_path`:
  - Added top utility bar (city, hours, click-to-call phone/email) and sticky shop navigation (`Services`, `AC Units`, `Coverage`, `About`, `Book a Service`).
  - Upgraded the hero to a split daylight layout featuring authentic technician photography (`public/images/hero-ac-service.jpg`), supported unit-type badges, lowest published starting rate pill, and live service/hours readiness strip.
  - Replaced bare empty-state boxes with a 3-card core service photo showcase (`public/images/service-*.jpg`) for new shops and added one-click `StorefrontActionLink` booking actions (`src/components/StorefrontActionLink.tsx`) that preselect service type and notes inside `PublicInquiryForm.tsx`.
  - Added per-barangay coverage pill tags, a "What happens next" booking summary rail beside `PublicInquiryForm`, and a live real-time storefront hero preview inside `StorefrontSettingsForm.tsx`.
- Added unit test coverage in `src/lib/storefront-helpers.test.ts` and `src/components/PublicInquiryForm.test.tsx`.

## [0.14.3] - 2026-12-01
### Changed
- Upgraded `BrandMark` (`src/components/BrandMark.tsx`) and app favicon (`src/app/icon.svg`) to the selected Concept A ATech Aircon geometric `"A"` + twin airflow ribbon emblem, removed boilerplate `src/app/favicon.ico`, and added unit test coverage in `src/components/BrandMark.test.tsx`.

## [0.14.2] - 2026-12-01
### Changed
- Updated `BrandMark` (`src/components/BrandMark.tsx`) and app favicon (`src/app/icon.svg`) to the custom geometric ATech Aircon vector brand emblem ("A" monogram with ice-cyan airflow louvers and frost crystal).

## [0.14.1] - 2026-11-30
### Security & Fixes
- `BUG-001`: Added authenticated BFF proxy route `GET /api/expenses/[id]/receipt` and updated `ExpenseTrackerView` receipt preview modal to fetch through it (`Cache-Control: private, no-store`).
- `BUG-004`: Added `Content-Security-Policy`, `Strict-Transport-Security` (production), and `Permissions-Policy` headers in `src/proxy.ts`.
- `BUG-005`: Disambiguated `Web Inquiries` link locator in `e2e/crm-geotagging.spec.ts`.
- `BUG-006`: Configured elevated dev rate limits for the Playwright API webServer in `playwright.config.ts`.
- `BUG-007`: Added `fetchAllTenantCustomers()` (paginated `per_page=50`) so the Invoice Creator customer picker includes all active customers beyond the first 20.
- `BUG-008`: Added `fetchAllPayableInvoices()` using `payable=1` so the AR Payment Ledger never drops unpaid invoices behind paid/draft/void bills.
- `BUG-011`: Added timezone-aware `todayInTimeZone()` helper (`Asia/Manila` default) for default form dates across Invoices, Payments, Expenses, and AR Aging reports.
- `BUG-014`: Added `Escape`-key dismissal to modals in `SalesInvoicingView`, `PostPaymentModal`, and `ExpenseTrackerView`.
- `BUG-015`: Revoked issued Bearer token via `/auth/logout` when a non-super-admin attempts to sign in to `/super-admin/login`.

## [0.14.0] - 2026-11-30
### Added
- Phase 17 (`tenant-app`): Financial Reports — Sales, Expense & Net Income (`/sites/[slug]/admin/reports/financials`, `src/components/FinancialReportsView.tsx`, `src/lib/reports.ts`):
  - Date-filtered (`From` / `To`) Sales Report (AC Unit Sales vs. Servicing & Labor vs. Parts & Freon vs. Other) and Expense Report (by category: COGS & Parts, Fuel & Field Ops, Overhead) with visual proportion bars.
  - Profit & Loss summary KPIs and statement table (`Gross Sales - Total Expenses = Net Income` + profit margin %) with an interactive **Accrual Basis (Billed) vs. Cash Basis (Collected)** toggle and cross-basis comparison card.
- 1 new Vitest component test (`FinancialReportsView.test.tsx`; 44 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/financial-reports.spec.ts`, 45 total E2E tests).

## [0.13.0] - 2026-11-30
### Added
- Phase 16 (`tenant-app`): Financial Report — Accounts Receivable Aging (`/sites/[slug]/admin/reports/ar-aging`, `src/components/ArAgingReportView.tsx`, `src/lib/reports.ts`):
  - Date-filtered (`As of Date`) AR Aging summary cards (`Total Unpaid AR`, `Current`, `1–30 Days`, `31–60 Days`, `60+ Days`) with clickable bracket filtering and proportional aging bar.
  - Searchable Overdue Bracket `Combobox`, debounced customer/invoice search, and detailed unpaid receivables table with days overdue badges.
- 1 new Vitest component test (`ArAgingReportView.test.tsx`; 43 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/ar-aging-report.spec.ts`, 42 total E2E tests).

## [0.12.0] - 2026-11-30
### Added
- Phase 15 (`tenant-app`): Tenant Admin Command Center Dashboard (`/sites/[slug]/admin`, `src/components/TenantDashboardView.tsx`, `src/components/CustomerPinsMap.tsx`, `src/components/CustomerPinsMapInner.tsx`, `src/lib/dashboard.ts`):
  - 8 clickable operational & financial KPI cards (`Today's Scheduled Jobs`, `Pending Web Inquiries`, `Due / Overdue PMS (30d)`, `Outstanding AR Balance`, `Month Sales Billed`, `Month Collections`, `Month Expenses`, `Customers & AC Units`).
  - Live operational panels for Today's Scheduled Jobs, Pending Web Inquiries, and Due/Overdue PMS Reminders.
  - Dynamic (`ssr: false`) React-Leaflet + OpenStreetMap multi-pin view of geotagged customer locations with popups and external Google Maps routing links.
- 1 new Vitest component test (`TenantDashboardView.test.tsx`; 42 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/tenant-dashboard.spec.ts`, 39 total E2E tests).

## [0.11.0] - 2026-11-30
### Added
- Phase 14 (`tenant-app`): Categorized Expense Tracker & Supplier Receipt Uploads (`/sites/[slug]/admin/expenses`, `src/components/ExpenseTrackerView.tsx`, `src/lib/expenses.ts`, `src/lib/expense-actions.ts`):
  - Category KPI cards (`Total Expenses`, `COGS & Parts`, `Fuel & Field Ops`, `Overhead`), debounced search (`300ms`), searchable Category `Combobox`, and `From`/`To` date filters.
  - Create / Edit Expense modal with validated supplier receipt image upload (`JPEG`/`PNG`/`WebP <= 5MB`), full-size receipt image preview modal, and `business_admin` soft delete.
- 1 new Vitest component test (`ExpenseTrackerView.test.tsx`; 41 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/expense-tracker.spec.ts`, 36 total E2E tests).

## [0.10.0] - 2026-11-30
### Added
- Phase 13 (`tenant-app`): AR Payment Ledger & Transactional Payment Posting (`/sites/[slug]/admin/payments`, `src/components/ArPaymentLedgerView.tsx`, `src/components/PostPaymentModal.tsx`, `src/lib/payments.ts`, `src/lib/payment-actions.ts`):
  - Collection summary KPI cards (`Total Posted Collections`, `Cash`, `GCash`, `Bank Transfer`), debounced search (`300ms`), and searchable Payment Method `Combobox` filter.
  - Reusable **Post AR Payment** modal supporting Cash, GCash, Bank Transfer, and Other methods, OR/AR number, reference number, `Pay Full` quick-fill, projected remaining AR balance preview, and auto-generated `Idempotency-Key` forwarded via header and body (`apiFetch` custom header support).
  - Integrated **Post Payment** action directly into `/sites/[slug]/admin/invoices` table rows and the Invoice Detail modal alongside the posted payments history table.
- 1 new Vitest component test (`ArPaymentLedgerView.test.tsx`; 40 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/ar-payment-posting.spec.ts`, 33 total E2E tests).

## [0.9.0] - 2026-11-30
### Added
- Phase 12 (`tenant-app`): Sales, Job Orders & Invoicing (`/sites/[slug]/admin/invoices`, `src/components/SalesInvoicingView.tsx`, `src/lib/invoices.ts`, `src/lib/invoice-actions.ts`):
  - Accounts Receivable & billing summary KPI cards (`Total Billed`, `Total Collected`, `Accounts Receivable Balance`).
  - Debounced search (`300ms`) and searchable `Combobox` filters for Document Type (`Invoice`, `Job Order`) and Payment/Issue Status (`Issued`, `Partially Paid`, `Paid`, `Draft`, `Void`).
  - Transactional **Create Job Order / Invoice** modal with searchable `Combobox` controls for Customer, Document Type, Initial Status, and per-line Category (`AC Unit Sale`, `Servicing / Labor`, `Parts / Freon`, `Other Charge`), plus live formatted subtotal, discount, tax, total, and initial AR balance calculations.
  - Invoice Detail modal displaying itemized line items and status transition buttons (`Issue Document` for drafts, `Void Document` for `business_admin` on unpaid bills).
- 1 new Vitest component test (`SalesInvoicingView.test.tsx`; 39 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/sales-invoicing.spec.ts`, 30 total E2E tests).

## [0.8.0] - 2026-11-30
### Added
- Phase 11 (`tenant-app`): Service History per AC Unit & Automated PMS Due Filter (`/sites/[slug]/admin/services`, `src/components/ServiceHistoryView.tsx`, `src/components/UnitServiceLogModal.tsx`, `src/lib/services.ts`, `src/lib/service-actions.ts`):
  - Per-unit **Log Service & Historical Service Timeline** modal on `/sites/[slug]/admin/customers/[id]` supporting service date, searchable service type and status `Combobox` controls, assigned technician, parts used, freon type and weight (kg), remarks, and next PMS due date (`+3 Months` / `+6 Months` quick buttons).
  - Dedicated `/sites/[slug]/admin/services` page with **Automated PMS Due Filter** tabs (`All Service Logs`, `PMS Due / Overdue (30 Days)`, `Overdue Only`, `Upcoming Scheduled PMS`), debounced search, searchable `Combobox` filters, and color+icon PMS Due status badges.
- 1 new Vitest component test (`ServiceHistoryView.test.tsx`; 38 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/service-history.spec.ts`, 27 total E2E tests).

## [0.7.0] - 2026-11-30
### Added
- Phase 10 (`tenant-app`): Customer AC Unit Registry (`/sites/[slug]/admin/customers/[id]`, `src/components/CustomerUnitsView.tsx`, `src/lib/units.ts`, `src/lib/unit-actions.ts`):
  - Linked from every customer card in `/sites/[slug]/admin/customers` via **"Manage AC Units (N)"**.
  - Debounced search across brand, model, serial number, and room location; searchable `Combobox` filters for Unit Type and Operational Status.
  - Accessible Register / Edit AC Unit modal supporting brand, model, searchable unit type `Combobox`, horsepower (HP), inverter toggle, serial number, room location, install date, warranty date, operational status, and technician notes, plus soft-delete for `business_admin`.
- 1 new Vitest component test (`CustomerUnitsView.test.tsx`; 37 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/unit-registry.spec.ts`, 24 total E2E tests).

## [0.6.0] - 2026-11-30
### Added
- Phase 9 (`tenant-app`): Customer CRM, Web Inquiry Queue, and React-Leaflet + OpenStreetMap Geotagging:
  - `/sites/[slug]/admin/inquiries` (`src/components/InquiryQueueView.tsx`): debounced search, searchable `Combobox` filters (status, service type), status actions (`Mark Contacted`, `Close`), and 1-click **Convert to Customer**.
  - `/sites/[slug]/admin/customers` (`src/components/CustomerCrmView.tsx`, `src/components/CustomerLocationMap.tsx`): debounced search, Geotag filter `Combobox`, manual customer registration & edit modal with `dynamic(..., { ssr: false })` React-Leaflet OpenStreetMap pin picker (with `© OpenStreetMap contributors` attribution), **"Get Current Location"** GPS button, latitude/longitude inputs, and external Google Maps turn-by-turn navigation link.
- 2 new Vitest component test files (`InquiryQueueView.test.tsx`, `CustomerCrmView.test.tsx`; 36 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/crm-geotagging.spec.ts`, 21 total E2E tests).

## [0.5.0] - 2026-11-30
### Added
- Phase 8 (`tenant-app`): Public Inquiry / Booking Form on each tenant storefront (`src/components/PublicInquiryForm.tsx`, `src/lib/inquiry-actions.ts`):
  - Searchable `Combobox` for Service Needed (`Aircon Cleaning`, `Aircon Installation`, `Repair / Troubleshooting`, `Preventive Maintenance (PMS)`, `Freon Charging`, `Inspection / Diagnostics`, `Aircon Unit Purchase`, `Other Request`).
  - `onBlur` field validation, preferred date picker, location fields, and mandatory RA 10173 explicit opt-in consent checkbox (never pre-checked, links to Privacy Policy).
  - Confirmation state (`role="status"`) displaying inquiry reference `INQ-#id` and preferred date formatted in the tenant's timezone.
- 2 new Vitest component tests (`PublicInquiryForm.test.tsx`; 34 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/public-inquiry.spec.ts`, 18 total E2E tests).

## [0.4.0] - 2026-11-30
### Added
- Phase 7 (`tenant-app`): Dynamic Tenant Storefront (`/sites/[slug]`) and Admin Storefront Customizer (`/sites/[slug]/admin/settings`):
  - WCAG 2.1 contrast & asset URL helpers (`src/lib/color.ts`) ensuring readable foreground text on tenant-overridden brand colors.
  - Dynamic storefront displaying uploaded logo, brand colors, tagline, about, business hours, formatted Service Rates, AC Unit Catalog (with Inverter badges), and Coverage Areas.
  - Storefront Customizer (`src/components/StorefrontSettingsForm.tsx`, `src/lib/storefront-actions.ts`) with logo upload, color pickers with live contrast check, searchable timezone/currency/unit-type `Combobox` controls, and dynamic editors for coverage areas, service rates, and AC catalog.
- 4 new Vitest tests (`color.test.ts`, `StorefrontSettingsForm.test.tsx`; 32 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/storefront-customizer.spec.ts`, 15 total E2E tests).

## [0.3.0] - 2026-11-30
### Added
- Phase 6 (`tenant-app`): ATech Super Admin Portal (`/super-admin`) with platform KPI cards, debounced search, searchable `Combobox` filters (account status, subscription plan, billing status), responsive table/card business list, pagination, 1-click approve/reactivate, suspension modal with reason, and subscription management modal (`src/lib/super-admin.ts`, `src/lib/super-admin-actions.ts`, `src/components/SuperAdminDashboard.tsx`).
- 3 new Vitest component tests (28 total) and 3 Playwright E2E tests across 1440px, 768px, and 375px (`e2e/super-admin.spec.ts`, 12 total E2E tests).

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
