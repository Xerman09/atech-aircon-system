/**
 * Retakes the numbered screenshots of the shop manuals (public/images/manuals/*.webp): all of them, or only the ones named,
 * in light and dark (THEMES=dark takes only the dark ones).
 * This app loads its data on the server, so the script answers on :8099 and starts its own copy of the app against it.
 * The manuals listed below use the made-up replies in this file. The ones in scripts/manuals use the practice system
 * (scripts/manuals/practice.mjs), which has its own database. Needs the marketing site on :3000 for the directory picture.
 *
 *   API_URL=http://localhost:8099/v1 NEXT_PUBLIC_API_URL=http://localhost:8099/v1 npm run build
 *   node scripts/manuals/practice.mjs up
 *   node scripts/capture-manuals.mjs [name of a file in scripts/manuals] [after-sign-up] [sign-in] [dashboard] [first-day] [plans] [business-details]
 */
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { createServer, request } from "node:http";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { takeManual } from "./manuals/camera.mjs";
import { startApi } from "./manuals/practice.mjs";

const API_PORT = 8099;
const APP_PORT = 3099;
const API = `http://localhost:${API_PORT}/v1`;
const APP = `http://localhost:${APP_PORT}`;
const MARKETING = process.env.MARKETING_URL ?? "http://localhost:3000";
const OUT = "public/images/manuals";
const SLUG = "cool-breeze-aircon";
const THEMES = (process.env.THEMES ?? "light,dark").split(",");

const shop = {
  id: 1, slug: SLUG, name: "Cool Breeze Aircon", status: "pending", phone: "0917 123 4567", email: "maria@example.com",
  address_line: null, barangay: "Malanday", city: "City of Marikina", province: "Metro Manila", postal_code: "1805", logo_path: null,
  primary_color: null, accent_color: null, timezone: "Asia/Manila", currency: "PHP", tagline: null, about: null, business_hours: null,
  coverage_areas: [], service_rates: [], ac_catalog: [], storefront_layout: null, storefront_custom_css: null,
  subscription_plan: "free", subscription_status: "trialing", subscription_expires_at: null, created_at: null,
};
const user = { id: 1, role: "business_admin", full_name: "Maria Santos", email: "maria@example.com", phone: null, timezone: "Asia/Manila", mfa_enabled: false, last_login_at: null, business: shop };
const kpis = Object.fromEntries(["today_jobs_count", "pending_inquiries_count", "due_pms_count", "total_customers", "total_units", "month_sales_billed", "month_collections", "month_expenses", "outstanding_ar_balance"].map((k) => [k, 0]));
const replies = {
  "/v1/auth/me": user,
  "/v1/business": shop,
  "/v1/dashboard": { as_of_date: "2026-12-25", kpis, today_jobs: [], pending_inquiries: [], due_pms: [], geotagged_customers: [] },
  [`/v1/public/businesses/${SLUG}`]: shop,
};

/** A busy shop on the Starter plan, for the dashboard tour. All names and numbers are made up. */
const today = "2026-12-25";
const job = (id, customer_name, unit_brand, unit_model, service_type, status, technician_name) => ({ id, customer_id: id, customer_unit_id: id, service_date: today, scheduled_time: null, service_type, status, technician_name, customer_name, customer_code: null, customer_phone: null, customer_city: null, unit_brand, unit_model, unit_room_location: null });
const inquiry = (id, full_name, service_type, phone, city, status) => ({ id, full_name, phone, city, barangay: null, service_type, preferred_date: null, status, created_at: null });
const pms = (id, customer_name, unit_brand, unit_room_location, next_pms_due_date) => ({ id, customer_id: id, customer_unit_id: id, service_date: "2026-06-25", next_pms_due_date, pms_due_state: next_pms_due_date < today ? "overdue" : "due_soon", service_type: "PMS cleaning", technician_name: null, customer_name, customer_phone: null, unit_brand, unit_model: null, unit_room_location });
const pin = (id, full_name, barangay, latitude, longitude, unit_count) => ({ id, customer_code: null, full_name, phone: null, city: "City of Marikina", barangay, latitude, longitude, unit_count });
const starterShop = { ...shop, status: "active", subscription_plan: "starter", subscription_status: "active", modules: { expense_tracker: false, chart_of_accounts: false, financial_reports: false, brand_customizer: false, storefront_builder: false, ai_storefront_builder: false, subdomain_routing: false } };
const busyShop = {
  "/v1/auth/me": { ...user, last_login_at: "2026-12-25T08:05:00+08:00", business: starterShop },
  "/v1/business": starterShop,
  "/v1/dashboard": {
    as_of_date: today,
    kpis: { today_jobs_count: 2, pending_inquiries_count: 2, due_pms_count: 2, total_customers: 24, total_units: 41, month_sales_billed: 48500, month_collections: 36200, month_expenses: 0, outstanding_ar_balance: 18750 },
    today_jobs: [job(1, "Ana Dela Cruz", "Daikin", "D-Smart", "PMS cleaning", "scheduled", "Jun Ramos"), job(2, "Ben Aquino", "Carrier", "Optima", "Repair", "in_progress", "Leo Cruz")],
    pending_inquiries: [inquiry(1, "Carla Mendoza", "Installation", "0917 000 0001", "Pasig", "new"), inquiry(2, "Dino Garcia", "PMS cleaning", "0917 000 0002", "Quezon City", "contacted")],
    due_pms: [pms(1, "Ella Torres", "Panasonic", "Bedroom", "2026-12-18"), pms(2, "Felix Lim", "LG", "Living room", "2027-01-08")],
    geotagged_customers: [pin(1, "Ana Dela Cruz", "Malanday", 14.6505, 121.0935, 2), pin(2, "Ella Torres", "Concepcion Uno", 14.6498, 121.1035, 1), pin(3, "Felix Lim", "Santo Niño", 14.6385, 121.0965, 3)],
  },
};
/** A new shop's first test booking and first customer. */
const person = { business_id: 1, email: null, address_line: null, consent_at: null, created_at: "2026-12-25T09:30:00+08:00" };
const newShop = {
  "/v1/inquiries": [{ ...person, id: 1, full_name: "Maria Santos (test)", phone: "0917 123 4567", barangay: "Malanday", city: "City of Marikina", service_type: "cleaning", preferred_date: "2026-12-28", message: "Test booking", status: "new", converted_customer_id: null, converted_at: null, consent_given: true, consent_version: null, source: "web" }],
  "/v1/customers": [{ ...person, id: 1, customer_code: "CUST-0001", customer_type: "person", full_name: "Ana Dela Cruz", phone: "0917 000 0003", barangay: "Malanday", city: "City of Marikina", province: "Metro Manila", latitude: 14.6505, longitude: 121.0935, notes: null, source_inquiry_id: null, unit_count: 0 }],
};
/** A shop with its details filled in. */
const detailedShop = { ...starterShop, address_line: "12 Rizal Street", business_hours: "Mon-Sat, 8:00 AM - 6:00 PM" };
const filledIn = { "/v1/auth/me": { ...user, business: detailedShop }, "/v1/business": detailedShop, [`/v1/public/businesses/${SLUG}`]: detailedShop };
let sample = {};
/** True while the pictures come from the practice system: every request is passed on to its API. */
let practice = false;

/** Anything not listed answers 404, exactly how the API answers for a suspended shop. */
const api = createServer((req, res) => {
  if (practice) {
    const onward = request({ host: "127.0.0.1", port: 8098, path: req.url, method: req.method, headers: req.headers }, (reply) => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    });
    onward.on("error", () => res.destroy());
    req.pipe(onward);
    return;
  }
  const path = new URL(req.url, API).pathname;
  if (path === "/v1/auth/login") {
    res.writeHead(401, { "content-type": "application/json" });
    res.end(JSON.stringify({ success: false, error: { code: "unauthorized", message: "Invalid email, password or business." } }));
    return;
  }
  const data = sample[path] ?? replies[path];
  if (!data) console.log("404", req.url);
  res.writeHead(data ? 200 : 404, { "content-type": "application/json" });
  res.end(JSON.stringify(data ? { success: true, data, meta: Array.isArray(data) ? { total: data.length } : {}, error: null } : { success: false, error: { code: "not_found", message: "Not found." } }));
});

/** Draws a red numbered box right after the text of each target, or within it (`inside`) when other text follows closely, or under it ("below"). */
function mark(targets) {
  document.querySelectorAll("[data-manual-mark]").forEach((e) => e.remove());
  for (const { el, n, inside } of targets) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = ["BUTTON", "A"].includes(el.tagName) ? el.getBoundingClientRect() : range.getBoundingClientRect();
    const box = document.createElement("span");
    box.dataset.manualMark = "";
    box.textContent = String(n);
    box.style.cssText = `position:absolute;left:${Math.min(r.right + 6, innerWidth - 34) + scrollX}px;top:${r.top + r.height / 2 - 13 + scrollY}px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 4px;border:3px solid #dc2626;background:#fff;color:#dc2626;font:700 15px/1 Arial,sans-serif;z-index:50;`;
    if (inside === "below") Object.assign(box.style, { left: `${r.left + r.width / 2 - 13 + scrollX}px`, top: `${r.bottom - 2 + scrollY}px` });
    if (inside === true) {
      Object.assign(box.style, { position: "static", margin: "-4px 4px", verticalAlign: "middle" });
      el.append(box);
    } else document.body.append(box);
  }
}

/** Opens a browser at one width and theme and hands the manual its helpers. */
async function capture(browser, manual, suffix, width, height, theme) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: theme });
  await context.addCookies([{ name: "atech_session", value: "sample", url: APP }]);
  await context.addInitScript((theme) => {
    localStorage.setItem("atech-cookie-consent", "rejected");
    localStorage.setItem("atech-theme", theme);
  }, theme);
  if (!MANUALS[manual].map) await context.route(/tile\.openstreetmap\.org/, (route) => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  const open = async (url, ready) => {
    await page.goto(url, { waitUntil: "load" });
    await ready.waitFor();
    await page.addStyleTag({ content: "header.sticky{position:static!important} nextjs-portal,a[href='#main'],a[href='#main-content']{display:none!important}" });
    await page.waitForTimeout(400);
  };
  /** Pictures the page between two elements (from the very top when `first` is null): its full width, or only `part` of it. */
  const shot = async (name, first, last, marks, part = { x: 0, width }) => {
    const targets = await Promise.all(marks.map(async ([n, locator, inside]) => ({ n, inside, el: await locator.elementHandle() })));
    await page.evaluate(mark, targets);
    const edge = async (locator, side) => locator.evaluate((e, s) => e.getBoundingClientRect()[s] + scrollY, side);
    const top = first ? (await edge(first, "top")) - 16 : 0;
    const clip = { ...part, y: top, height: (await edge(last, "bottom")) + 16 - top };
    const file = `${OUT}/${manual}-${name}${suffix}${theme === "dark" ? "-dark" : ""}.webp`;
    const info = await sharp(await page.screenshot({ fullPage: true, clip })).webp({ quality: 82 }).toFile(file);
    console.log(file, info.width, info.height, `${Math.round(info.size / 1024)} KB`);
  };

  await MANUALS[manual].take({ context, page, open, shot });
  await context.close();
}

async function afterSignUp({ page, open, shot }) {
  const notice = page.getByText("Account pending platform approval");
  await open(`${APP}/sites/${SLUG}/admin`, notice);
  await shot("pending", null, page.locator("section", { hasText: "Welcome back" }), [[1, notice]]);
  const card = (name) => page.locator("a", { has: page.getByRole("heading", { name, exact: true }) });
  await shot("setup", page.getByRole("heading", { name: "Operations Modules" }), card("Web Inquiries"), [
    [2, page.getByRole("heading", { name: "Storefront Customizer" })],
    [3, page.getByRole("heading", { name: "Web Inquiries", exact: true })],
  ]);

  const setup = page.getByText("Workspace setup in progress.");
  await open(`${APP}/sites/${SLUG}`, setup);
  const book = page.locator("main a[href='#inquire']").first();
  await shot("booking", null, book, [[4, setup, true], [5, book, true]]);

  await page.route("**/v1/public/providers?**", (route) => route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { success: true, data: [{ ...shop, status: "active" }], meta: { page: 1, per_page: 12, total: 1, total_pages: 1 }, error: null } }));
  const listing = page.locator("article", { hasText: shop.name });
  await open(`${MARKETING}/providers`, listing);
  await shot("listed", page.locator("#results-heading"), listing, [[6, listing.getByRole("heading")]]);

  const gone = page.getByRole("heading", { name: "Business storefront not found" });
  await open(`${APP}/sites/suspended-shop/admin/login`, gone);
  await shot("suspended", page.locator("span.size-14"), page.getByRole("link", { name: "Register your business" }), [[7, page.getByText("Workspace unavailable")]]);
}

async function signIn({ context, page, open, shot }) {
  // The sign in page sends signed-in visitors to the dashboard, so start signed out.
  const session = await context.cookies(APP);
  await context.clearCookies();
  const button = page.getByRole("button", { name: "Sign in to workspace" });
  await open(`${APP}/sites/${SLUG}/admin/login`, button);
  await page.getByLabel("Email address").fill("maria@example.com");
  await page.locator("input[name=password]").fill("Sample-Only-2026!");
  await page.getByText("Remember me for 30 days").click();
  await page.evaluate(() => document.activeElement?.blur());
  const card = page.locator("div.rounded-2xl", { has: page.locator("form") });
  await shot("form", null, card, [
    [1, page.getByText("Email address", { exact: true })],
    [2, page.getByText("Password", { exact: true })],
    [3, page.getByText("Remember me for 30 days")],
    [4, button, true],
  ]);
  await button.click();
  const error = page.getByText("Invalid email, password or business.");
  await error.waitFor();
  await page.waitForTimeout(300);
  await shot("error", card, page.getByLabel("Email address"), [[5, error, true]]);

  await context.addCookies(session);
  const profile = page.getByRole("button", { name: /^Profile menu/ });
  await open(`${APP}/sites/${SLUG}/admin`, profile);
  await profile.click();
  const signOut = page.getByRole("menuitem", { name: "Sign out" });
  await page.waitForTimeout(400);
  await shot("menu", null, page.getByRole("menu"), [
    [6, profile, true],
    [7, page.getByRole("menuitem", { name: /^Switch to (dark|light) theme$/ }), true],
    [8, signOut, true],
  ]);
}

async function dashboard({ page, open, shot }) {
  const phone = page.viewportSize().width < 640;
  const url = `${APP}/sites/${SLUG}/admin`;
  const summary = page.getByRole("region", { name: "Workspace summary" });
  // Computers show the menu beside the page, so picture these two at computer width.
  if (!phone) await page.setViewportSize({ width: 1024, height: 1300 });
  await open(url, summary);
  await shot("top", null, page.locator("section", { hasText: "Welcome back" }), [
    [1, page.getByRole("button", { name: phone ? "Open navigation menu" : "Hide sidebar" }), "below"],
    [2, page.getByRole("button", { name: "Guides", exact: true }), true],
    [3, page.getByRole("button", { name: /^Profile menu/ }), true],
  ], phone ? undefined : { x: 256, width: 768 });

  if (phone) {
    await page.setViewportSize({ width: 390, height: 1300 });
    await open(url, summary);
    await page.getByRole("button", { name: "Open navigation menu" }).click();
  }
  const menu = page.getByRole("navigation", { name: phone ? "Shop admin menu" : "Shop admin", exact: true });
  const text = (name) => menu.getByText(name, { exact: true });
  await shot("menu", null, menu, [[4, text("Customers")], [5, text("Money")], [6, text("Expenses")], [7, text("Reports")], [8, text("Settings")], [9, text("Help")], [10, text("Your shop")]], phone ? undefined : { x: 0, width: 700 });

  if (!phone) await page.setViewportSize({ width: 700, height: 900 });
  await open(url, summary);
  const cards = page.getByRole("region", { name: "Operational and financial KPIs" });
  const card = (name) => cards.getByText(name, { exact: true });
  await shot("cards", cards, cards, [
    [11, card("Today's Scheduled Jobs")], [12, card("Pending Web Inquiries")], [13, card("Due / Overdue PMS (30d)")],
    [14, card("Outstanding AR Balance")], [15, card("Month Sales Billed")], [16, card("Customers & AC Units")],
  ]);
  const lists = page.getByRole("region", { name: "Operational queues" });
  const heading = (name) => lists.getByRole("heading", { name });
  await shot("lists", lists, lists, [[17, heading("Today's Scheduled Jobs")], [18, heading("Pending Web Inquiries")], [19, heading("Due PMS Reminders")]]);

  const map = page.getByRole("region", { name: "Geotagged customer pins map" });
  await map.scrollIntoViewIfNeeded();
  await page.locator(".leaflet-tile-loaded").first().waitFor();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  await shot("map", map, map, [[20, map.getByRole("heading")], [21, map.getByRole("link", { name: "Route" }).first(), true]]);
}

async function firstDay({ page, open, shot }) {
  const url = `${APP}/sites/${SLUG}/admin`;
  const save = page.getByRole("button", { name: "Save storefront settings" });
  await open(`${url}/settings`, save);
  const label = (name) => page.locator("label", { hasText: name });
  await page.getByLabel("Business Hours").fill("Mon-Sat, 8:00 AM - 6:00 PM");
  await page.getByLabel("Storefront Tagline").fill("Same-day aircon cleaning and repair in Marikina");
  await page.getByLabel("About Your Business").fill("Family-run shop with 8 years of experience in split-type and window-type aircon.");
  await page.getByRole("button", { name: "Add city" }).click();
  await page.locator("#cov-city-0").fill("City of Marikina");
  await page.locator("#cov-brgy-0").fill("Malanday, Concepcion Uno, Santo Niño");
  await page.getByRole("button", { name: "Add service rate" }).click();
  await page.locator("#rate-name-0").fill("Split-type cleaning");
  await page.locator("#rate-price-0").fill("1200");
  await page.locator("#rate-unit-0").fill("per unit");
  await page.locator("#rate-desc-0").fill("Indoor and outdoor unit");
  await page.evaluate(() => document.activeElement?.blur());
  const section = (name) => page.locator("section", { has: page.getByRole("heading", { name, exact: true }) }).last();
  await shot("details", label("Business Hours"), page.locator("#biz-about"), [[1, label("Business Hours")], [2, label("Storefront Tagline")], [2, label("About Your Business")]]);
  await shot("areas", section("Service Coverage Areas"), section("Service Coverage Areas"), [[3, page.getByRole("button", { name: "Add city" }), true], [4, page.locator("label[for=cov-brgy-0]")]]);
  await shot("rates", section("Service Rates"), section("Service Rates"), [[5, page.getByRole("button", { name: "Add service rate" }), true], [6, page.locator("label[for=rate-price-0]")]]);
  await shot("save", page.getByRole("link", { name: "View Storefront" }), save, [[7, save, true], [8, page.getByRole("link", { name: "View Storefront" }), true]]);

  const close = page.getByRole("button", { name: "Close", exact: true });
  await open(`${url}/inquiries`, close);
  const booking = page.locator("article");
  await shot("booking", booking, booking, [[9, booking.getByRole("heading"), true], [10, close, true]]);

  const add = page.getByRole("button", { name: "Add Customer" });
  await open(`${url}/customers`, add);
  const units = page.getByRole("button", { name: /^Manage AC Units/ });
  await shot("customers", page.getByRole("region", { name: "Filter customers" }), page.locator("article"), [[11, add, true], [12, units, true]]);
}

async function plans({ page, open, shot }) {
  const phone = page.viewportSize().width < 640;
  const url = `${APP}/sites/${SLUG}/admin`;
  await page.setViewportSize({ width: phone ? 390 : 1024, height: 1300 });
  await open(url, page.getByRole("region", { name: "Workspace summary" }));
  if (phone) await page.getByRole("button", { name: "Open navigation menu" }).click();
  const menu = phone ? page.getByRole("navigation", { name: "Shop admin menu" }) : page.getByRole("navigation", { name: "Shop admin", exact: true });
  await menu.waitFor();
  await page.waitForTimeout(400);
  const text = (name) => menu.getByText(name, { exact: true });
  await shot("menu", text("Money"), menu.getByRole("link", { name: /^Chart of accounts/ }), [[1, text("Payments")], [2, text("Expenses")]], phone ? undefined : { x: 0, width: 700 });

  if (!phone) await page.setViewportSize({ width: 700, height: 500 });
  const back = page.getByRole("link", { name: "Back to admin home" });
  await open(`${url}/expenses`, back);
  await shot("locked", page.locator("main span.size-12"), back, [[3, page.getByRole("heading", { level: 1 })], [4, back, true]]);

  const modules = page.getByRole("region", { name: "Workspace modules" });
  await open(url, modules);
  const card = (name) => modules.locator("a, div.items-start", { has: page.getByRole("heading", { name: new RegExp(`^${name}`) }) });
  await shot("cards", card("AR Payment Ledger"), card("Expense Tracker"), [
    [5, card("AR Payment Ledger").getByRole("heading"), true],
    [6, card("Expense Tracker").getByRole("heading"), true],
  ]);

  const builder = page.getByRole("tab", { name: /^Page Builder/ });
  await open(`${url}/settings`, builder);
  const accent = page.locator("#accent-color").locator("xpath=../..");
  await shot("branding", page.getByRole("tablist"), accent, [
    [7, builder, true], [8, page.locator("label", { hasText: "Upload logo" }), true],
    [9, page.locator("label[for=primary-color]")], [9, page.locator("label[for=accent-color]")],
  ]);
}

async function businessDetails({ page, open, shot }) {
  const save = page.getByRole("button", { name: "Save storefront settings" });
  await open(`${APP}/sites/${SLUG}/admin/settings`, save);
  await page.waitForLoadState("networkidle");
  const label = (id) => page.locator(`label[for=${id}]`);
  const list = (name) => page.locator("span[id$=-label]", { hasText: name });
  const locate = page.getByRole("button", { name: "Use my current location" });
  await shot("name", label("biz-name"), page.locator("#biz-hours"), [[1, label("biz-name")], [2, label("biz-hours")]]);
  await shot("contact", page.getByRole("heading", { name: "Contact, Location & Localization" }), page.locator("#ph-postal-code"), [
    [3, label("biz-phone")], [3, label("biz-email")], [4, label("biz-address")], [5, locate, true],
    [6, list("Province / Metro Manila")], [6, list("City / Municipality")], [6, list(/^Barangay$/)],
  ]);
  const zone = list("Timezone");
  await shot("local", zone, list(/^Currency$/).locator("xpath=.."), [[7, zone], [8, list(/^Currency$/)]]);
  await shot("save", page.getByRole("link", { name: "View Storefront" }), save, [[9, save, true]]);

  const phone = page.locator("#inquire a[href^='tel:']").last();
  await open(`${APP}/sites/${SLUG}`, phone);
  const details = phone.locator("xpath=..");
  await shot("result", details, details, [[10, phone.locator("span").last(), true]]);
}

/** `height` is the window height; a low one stops short pages from being stretched with blank space. */
const MANUALS = {
  "after-sign-up": { take: afterSignUp, height: 900 },
  "sign-in": { take: signIn, height: 400 },
  dashboard: { take: dashboard, height: 900, sample: busyShop, map: true },
  "first-day": { take: firstDay, height: 900, sample: newShop },
  plans: { take: plans, height: 500, sample: busyShop },
  "business-details": { take: businessDetails, height: 900, sample: filledIn },
};
const LIVE = readdirSync("scripts/manuals").filter((f) => !["camera.mjs", "practice.mjs"].includes(f)).map((f) => f.replace(/\.mjs$/, ""));
const chosen = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(MANUALS), ...LIVE];
const unknown = chosen.filter((name) => !MANUALS[name] && !existsSync(`scripts/manuals/${name}.mjs`));
if (unknown.length) throw new Error(`Unknown manual: ${unknown.join(", ")}`);

await new Promise((resolve, reject) => api.once("error", reject).listen(API_PORT, resolve));
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(APP_PORT)], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, API_URL: API, NEXT_PUBLIC_API_URL: API } });
const stopPractice = chosen.some((name) => !MANUALS[name]) ? await startApi() : () => {};
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) {
    if (await fetch(`${APP}/sites/${SLUG}`).then((r) => r.ok, () => false)) break;
    if (i > 40 || app.exitCode !== null) throw new Error("The app did not start. Build it first.");
    await new Promise((r) => setTimeout(r, 500));
  }
  practice = true;
  const queue = chosen.filter((name) => !MANUALS[name]);
  await Promise.all([1, 2].map(async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      // One wrong button name should not stop the others.
      await takeManual({ browser, app: APP, marketing: MARKETING, id: name, themes: THEMES }).catch((e) => {
        console.error(`FAILED ${e.message}`);
        process.exitCode = 1;
      });
    }
  }));
  practice = false;
  for (const name of chosen.filter((name) => MANUALS[name])) {
    const { height } = MANUALS[name];
    sample = MANUALS[name].sample ?? {};
    await Promise.all(THEMES.flatMap((theme) => [capture(browser, name, "", 700, height, theme), capture(browser, name, "-phone", 390, height, theme)]));
  }
} finally {
  await browser.close();
  app.kill();
  stopPractice();
  api.close();
  api.closeAllConnections();
}
