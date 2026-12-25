/**
 * Retakes the numbered screenshots of the after sign-up manual (public/images/manuals/after-sign-up-*.webp).
 * This app loads its data on the server, so the script serves made-up data on :8099 and starts its own copy of the app
 * against it. No database is used. Needs the marketing site on :3000 for the directory picture.
 *
 *   API_URL=http://localhost:8099/v1 NEXT_PUBLIC_API_URL=http://localhost:8099/v1 npm run build
 *   node scripts/capture-after-sign-up-manual.mjs
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const API_PORT = 8099;
const APP_PORT = 3099;
const API = `http://localhost:${API_PORT}/v1`;
const APP = `http://localhost:${APP_PORT}`;
const MARKETING = process.env.MARKETING_URL ?? "http://localhost:3000";
const OUT = "public/images/manuals";
const SLUG = "cool-breeze-aircon";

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

/** Anything not listed answers 404, exactly how the API answers for a suspended shop. */
const api = createServer((req, res) => {
  const data = replies[new URL(req.url, API).pathname];
  if (!data) console.log("404", req.url);
  res.writeHead(data ? 200 : 404, { "content-type": "application/json" });
  res.end(JSON.stringify(data ? { success: true, data, meta: {}, error: null } : { success: false, error: { code: "not_found", message: "Not found." } }));
});

/** Draws a red numbered box right after the text of each target, or within it (`inside`) when other text follows closely. */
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
    if (inside) {
      Object.assign(box.style, { position: "static", margin: "-4px 4px", verticalAlign: "middle" });
      el.append(box);
    } else document.body.append(box);
  }
}

async function capture(browser, suffix, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2, colorScheme: "light" });
  await context.addCookies([{ name: "atech_session", value: "sample", url: APP }]);
  await context.addInitScript(() => {
    localStorage.setItem("atech-cookie-consent", "rejected");
    localStorage.setItem("atech-theme", "light");
  });
  await context.route(/tile\.openstreetmap\.org/, (route) => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  const open = async (url, ready) => {
    await page.goto(url, { waitUntil: "load" });
    await ready.waitFor();
    await page.addStyleTag({ content: "header.sticky{position:static!important} nextjs-portal{display:none!important}" });
    await page.waitForTimeout(400);
  };
  /** Pictures the full width of the page between two elements (from the very top when `first` is null). */
  const shot = async (name, first, last, marks) => {
    const targets = await Promise.all(marks.map(async ([n, locator, inside]) => ({ n, inside, el: await locator.elementHandle() })));
    await page.evaluate(mark, targets);
    const edge = async (locator, side) => locator.evaluate((e, s) => e.getBoundingClientRect()[s] + scrollY, side);
    const top = first ? (await edge(first, "top")) - 16 : 0;
    const clip = { x: 0, y: top, width, height: (await edge(last, "bottom")) + 16 - top };
    const file = `${OUT}/after-sign-up-${name}${suffix}.webp`;
    const info = await sharp(await page.screenshot({ fullPage: true, clip })).webp({ quality: 82 }).toFile(file);
    console.log(file, info.width, info.height, `${Math.round(info.size / 1024)} KB`);
  };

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
  await context.close();
}

await new Promise((resolve, reject) => api.once("error", reject).listen(API_PORT, resolve));
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(APP_PORT)], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, API_URL: API, NEXT_PUBLIC_API_URL: API } });
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) {
    if (await fetch(`${APP}/sites/${SLUG}`).then((r) => r.ok, () => false)) break;
    if (i > 40 || app.exitCode !== null) throw new Error("The app did not start. Build it first.");
    await new Promise((r) => setTimeout(r, 500));
  }
  await Promise.all([capture(browser, "", 700), capture(browser, "-phone", 390)]);
} finally {
  await browser.close();
  app.kill();
  api.close();
  api.closeAllConnections();
}
