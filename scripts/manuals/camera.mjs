/**
 * Takes the pictures of one manual on the practice system (`practice.mjs`). Each manual's shots live in `<id>.mjs` beside this file:
 * `export default { height, map, as, async take(tools) {} }`, where `as` is who is signed in: "shop" (default), "super" or "guest".
 * Takes run four times at once (two widths, two themes) on the same data, so they may fill in forms but never save anything.
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { readState, SLUG } from "./practice.mjs";

const OUT = "public/images/manuals";

/** Draws a red numbered box after the text of each target, or inside it (true), under it ("below") or before it ("before"). */
function mark(targets) {
  document.querySelectorAll("[data-manual-mark]").forEach((e) => e.remove());
  // Numbers inside a button make it wider, so they go first and the others are placed after.
  for (const { el, n, inside } of targets.sort((a, b) => (b.inside === true) - (a.inside === true))) {
    const box = document.createElement("span");
    box.dataset.manualMark = "";
    box.textContent = String(n);
    box.style.cssText = `position:absolute;box-sizing:border-box;display:inline-flex;flex:none;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 4px;border:3px solid #dc2626;background:#fff;color:#dc2626;font:700 15px/1 Arial,sans-serif;letter-spacing:0;z-index:9999;`;
    if (inside === true) {
      Object.assign(box.style, { position: "static", margin: "-4px 4px", verticalAlign: "middle" });
      el.append(box);
      continue;
    }
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = ["BUTTON", "A", "INPUT", "TEXTAREA"].includes(el.tagName) ? el.getBoundingClientRect() : range.getBoundingClientRect();
    // Nothing outside an open native dialog can be drawn over it.
    const home = el.closest("dialog") ?? document.body;
    const base = home === document.body ? { left: -scrollX, top: -scrollY } : { left: home.getBoundingClientRect().left + home.clientLeft - home.scrollLeft, top: home.getBoundingClientRect().top + home.clientTop - home.scrollTop };
    let [x, y] = [Math.min(r.right + 6, innerWidth - 34), r.top + r.height / 2 - 13];
    if (inside === "below") [x, y] = [r.left + r.width / 2 - 13, r.bottom - 2];
    if (inside === "before") x = r.left - 32;
    if (inside === "corner") [x, y] = [r.right - 20, r.top - 12];
    Object.assign(box.style, { left: `${x - base.left}px`, top: `${y - base.top}px` });
    home.append(box);
  }
}

/** Takes one manual at one width and theme. Sizes of the light pictures land in `sizes`. */
async function capture({ browser, app, marketing, id, manual, phone, theme, sizes }) {
  const { tokens, ids } = readState();
  const width = phone ? 390 : 700;
  const context = await browser.newContext({ viewport: { width, height: manual.height ?? 900 }, deviceScaleFactor: 2, colorScheme: theme });
  const token = tokens[manual.as ?? "shop"];
  if (token) await context.addCookies([{ name: "atech_session", value: token, url: app }]);
  await context.addInitScript((theme) => {
    localStorage.setItem("atech-cookie-consent", "rejected");
    localStorage.setItem("atech-theme", theme);
  }, theme);
  if (!manual.map) await context.route(/tile\.openstreetmap\.org/, (route) => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  /** Opens a page and waits until `ready` shows. */
  const open = async (url, ready) => {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 40_000 });
    await ready.first().waitFor();
    await page.addStyleTag({ content: "header.sticky{position:static!important} nextjs-portal,a[href='#main'],a[href='#main-content']{display:none!important} *{caret-color:transparent!important}" });
    await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {}); // Some pages keep a request open; the picture only needs `ready`.
    await page.waitForTimeout(400);
  };
  const box = (locator) => locator.evaluate((e) => { const r = e.getBoundingClientRect(); return { left: r.left + scrollX, right: r.right + scrollX, top: r.top + scrollY, bottom: r.bottom + scrollY }; });
  /**
   * Pictures the page from the top of `from` (null for the top of the page) to the bottom of `to`.
   * `across` limits it to the width of an element, such as an open form, or from the first to the last of a list, such as cells; otherwise it is the full page width.
   */
  const shot = async (name, marks, { from = null, to = from, across, pad = 16, below = pad } = {}) => {
    await page.evaluate(() => document.activeElement?.blur());
    const targets = await Promise.all(marks.map(async ([n, locator, inside]) => ({ n, inside, el: await locator.elementHandle() })));
    await page.evaluate(mark, targets);
    const top = from ? (await box(from)).top - pad : 0;
    const edges = across && await Promise.all([across].flat().map(box));
    const side = across ? { left: edges[0].left, right: edges.at(-1).right } : { left: 0, right: page.viewportSize().width };
    const clip = { x: side.left, y: Math.max(0, top), width: side.right - side.left, height: (await box(to)).bottom + below - Math.max(0, top) };
    const drawn = await page.evaluate(() => [...document.querySelectorAll("[data-manual-mark]")].map((e) => { const r = e.getBoundingClientRect(); return { n: e.textContent, x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; }));
    const where = `${id}-${name}${phone ? "-phone" : ""}${theme === "dark" ? "-dark" : ""}`;
    drawn.forEach((a, i) => {
      if (a.x < clip.x - 1 || a.y < clip.y - 1 || a.x + a.w > clip.x + clip.width + 1 || a.y + a.h > clip.y + clip.height + 1) console.warn(`CHECK ${where}: number ${a.n} is outside the picture`);
      for (const b of drawn.slice(i + 1)) if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) console.warn(`CHECK ${where}: numbers ${a.n} and ${b.n} overlap`);
    });
    const image = await sharp(await page.screenshot({ fullPage: true, clip })).webp({ quality: 80 }).toFile(`${OUT}/${where}.webp`);
    ((sizes[name] ??= {})[phone ? "phone" : "wide"] ??= {})[theme] = [image.width, image.height];
  };
  /** The label of a box, by its id. Ids that start with a hyphen are endings, for forms with generated ids. */
  const field = (id) => page.locator(`label[for${id.startsWith("-") ? "$" : ""}="${id}"]`);
  const pick = (name) => page.locator("span[id$=-label]", { hasText: name });
  /** The box of the open pop-up form. */
  const panel = page.locator("[role=dialog] > .rounded-2xl");
  const button = (name) => page.getByRole("button", { name });
  try {
    await manual.take({ page, context, open, shot, field, pick, button, panel, phone, ids, size: (w, h) => page.setViewportSize({ width: w, height: h }), app, marketing, site: `${app}/sites/${SLUG}`, admin: `${app}/sites/${SLUG}/admin`, root: `${app}/super-admin` });
  } catch (e) {
    await page.screenshot({ path: `${process.env.TEMP ?? "/tmp"}/manual-failed.png`, fullPage: true }).catch(() => {});
    throw new Error(`${id}${phone ? " (phone)" : ""} ${theme}: ${e.message}`);
  } finally {
    await context.close();
  }
}

/** Takes every picture of one manual and writes the sizes its page needs to `src/components/manuals/<id>.json`. */
export async function takeManual({ browser, app, marketing, id, themes }) {
  const { default: manual } = await import(`./${id}.mjs`);
  const sizes = {};
  await Promise.all(themes.flatMap((theme) => [false, true].map((phone) => capture({ browser, app, marketing, id, manual, phone, theme, sizes }))));
  const out = {};
  for (const [name, { wide, phone }] of Object.entries(sizes)) {
    for (const [kind, taken] of Object.entries({ wide, phone })) {
      const [first, ...rest] = Object.values(taken);
      if (rest.some((s) => String(s) !== String(first))) console.warn(`CHECK ${id}-${name} ${kind}: the light and dark pictures differ in size (${JSON.stringify(taken)})`);
    }
    out[name] = [...Object.values(wide)[0], ...Object.values(phone)[0]];
  }
  writeFileSync(`src/components/manuals/${id}.json`, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`${id}: ${Object.keys(out).length} pictures`);
}
