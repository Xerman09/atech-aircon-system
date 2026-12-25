/**
 * The practice system behind the manual pictures: its own throwaway database, filled through the real API with made-up shops.
 * It never touches the development database, and nothing in it is a real person or business.
 *
 *   node scripts/manuals/practice.mjs up      create it from scratch and keep the sign-in tokens in the temp folder
 *   node scripts/manuals/practice.mjs down    drop the database and delete the uploads
 *
 * Needs MySQL and the API repository beside this one (API_DIR, PHP_BIN to change where they are).
 */
import { execFileSync, spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const DB = "atech_aircon_manuals";
const PORT = 8098;
const API = `http://127.0.0.1:${PORT}/v1`;
const API_DIR = process.env.API_DIR ?? resolve("../api");
const PHP = process.env.PHP_BIN ?? "php";
const HOME = join(tmpdir(), "atech-aircon-manuals");
const STATE = join(HOME, "state.json");
export const SLUG = "cool-breeze-aircon";

// The API prefers these over its .env file, so the database named there is never used.
const env = {
  ...process.env, APP_ENV: "development", DB_NAME: DB, UPLOAD_DIR: join(HOME, "uploads"), MAIL_DRIVER: "log", MAIL_LOG_DIR: join(HOME, "mail"),
  BFF_SHARED_SECRET: "", TURNSTILE_SECRET_KEY: "", RATE_LIMIT_LOGIN_PER_15MIN: "1000", RATE_LIMIT_REGISTER_PER_HOUR: "1000", RATE_LIMIT_INQUIRY_PER_HOUR: "1000",
  CORS_ALLOWED_ORIGINS: "http://localhost:3099,http://localhost:3000,http://localhost:3098",
};
const php = (...args) => execFileSync(PHP, args, { cwd: API_DIR, env, stdio: ["pipe", "pipe", "inherit"] }).toString();
const drop = () => php("-r", `require 'bin/bootstrap.php'; App\\Database\\Connection::make(null)->exec('DROP DATABASE IF EXISTS \`${DB}\`');`);

/** Starts the practice API. Call the returned function to stop it. */
export async function startApi() {
  const server = spawn(PHP, ["-S", `127.0.0.1:${PORT}`, "-t", "public", "public/index.php"], { cwd: API_DIR, env, stdio: "ignore" });
  for (let i = 0; i < 160; i++) {
    if (await fetch(`${API}/health`).then((r) => r.ok, () => false)) return () => server.kill();
    if (server.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  server.kill();
  throw new Error("The practice API did not start.");
}

export const readState = () => JSON.parse(readFileSync(STATE, "utf8"));

/** A date `n` days from today, in Manila. */
const day = (n) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

async function call(method, path, body, token) {
  const form = body instanceof FormData;
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { ...(token && { authorization: `Bearer ${token}` }), ...(body && !form && { "content-type": "application/json" }), "idempotency-key": randomUUID() },
    body: form ? body : body && JSON.stringify(body),
  });
  const json = await res.json();
  if (!json.success) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(json.error)}`);
  return json.data;
}

const svg = async (width, height, inner) => new Blob([await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${inner}</svg>`)).png().toBuffer()], { type: "image/png" });
const upload = (field, blob, name, extra = {}) => {
  const form = new FormData();
  form.set(field, blob, name);
  for (const [k, v] of Object.entries(extra)) form.set(k, v);
  return form;
};
const unitPhoto = (damage) => svg(960, 640, `<rect width="960" height="640" fill="#dfe6ec"/><rect x="130" y="150" width="700" height="230" rx="28" fill="#fff" stroke="#b8c4cf" stroke-width="6"/><rect x="170" y="310" width="620" height="34" rx="10" fill="#8fa0af"/><circle cx="770" cy="200" r="10" fill="#22c55e"/>${damage}`);
const logo = () => svg(400, 400, `<rect width="400" height="400" rx="80" fill="#0f294a"/><g stroke="#38bdf8" stroke-width="26" stroke-linecap="round"><path d="M200 80v240M96 140l208 120M304 140L96 260"/></g>`);
const receipt = () => svg(600, 800, `<rect width="600" height="800" fill="#fff"/><g font-family="Arial" fill="#111"><text x="150" y="90" font-size="34" font-weight="700">SAMPLE SUPPLY</text><text x="60" y="190" font-size="26">Run capacitor 35uF x 4</text><text x="60" y="240" font-size="26">R32 refrigerant 3 kg</text><text x="60" y="360" font-size="32" font-weight="700">TOTAL  PHP 4,850.00</text></g>`);

async function seed() {
  const password = `Practice-${randomBytes(12).toString("base64url")}9!`;
  execFileSync(PHP, ["bin/create-super-admin.php", "Rica Mercado", "rica@example.com"], { cwd: API_DIR, env, input: `${password}\n`, stdio: ["pipe", "ignore", "pipe"] });
  const login = async (email, business_slug) => (await call("POST", "/auth/login", { email, password, ...(business_slug && { business_slug }) })).token;
  const root = await login("rica@example.com");

  const register = async (business_name, slug, first, last, city, barangay, plan) =>
    (await call("POST", "/public/register", { business_name, slug, owner_first_name: first, owner_last_name: last, email: `${first.toLowerCase()}@example.com`, phone: "0917 123 4567", password, city, barangay, province: "Metro Manila", plan, accept_terms: true })).business.id;
  const status = (id, value, reason) => call("PATCH", `/super-admin/businesses/${id}/status`, { status: value, reason }, root);
  const subscribe = (id, subscription_plan, subscription_status, days) => call("PATCH", `/super-admin/businesses/${id}/subscription`, { subscription_plan, subscription_status, subscription_expires_at: days === null ? null : day(days) }, root);

  // Other shops, for the super admin pictures.
  const arctic = await register("Arctic Air Services", "arctic-air-services", "Paolo", "Reyes", "Quezon City", "Bagumbayan", "pro");
  const frost = await register("FrostFix Cooling", "frostfix-cooling", "Liza", "Tan", "City of Pasig", "Kapitolyo", "starter");
  const metro = await register("Metro Chill Aircon", "metro-chill-aircon", "Noel", "Bautista", "City of Makati", "Poblacion", "free");
  const shopId = await register("Cool Breeze Aircon", SLUG, "Maria", "Santos", "City of Marikina", "Malanday", "enterprise");
  await register("Northside Cooling", "northside-cooling", "Jon", "Villanueva", "Quezon City", "Fairview", "starter");
  for (const id of [arctic, frost, metro, shopId]) await status(id, "active");
  await subscribe(arctic, "pro", "active", 5);
  await subscribe(frost, "starter", "past_due", -9);
  await subscribe(shopId, "enterprise", "active", 25);
  await status(metro, "suspended", "Unverified business details");
  const bill = (business_id, plan_key, amount_due, start, due) =>
    call("POST", "/super-admin/subscription-invoices", { business_id, plan_key, amount_due, billing_period_start: day(start), billing_period_end: day(start + 29), issue_date: day(Math.min(start, 0)), due_date: day(due) }, root);
  const paid = await bill(shopId, "enterprise", 4999, -5, 2);
  await call("POST", `/super-admin/subscription-invoices/${paid.id}/payments`, { amount: 4999, payment_date: day(-1), method: "gcash", reference_number: "GC-100245", idempotency_key: randomUUID() }, root);
  await bill(arctic, "pro", 1499, -2, 4);
  await bill(frost, "starter", 499, -39, -9);

  // The shop in the shop manuals.
  const t = await login("maria@example.com", SLUG);
  const api = (method, path, body) => call(method, path, body, t);
  await api("PATCH", "/business/storefront", {
    phone: "0917 123 4567", email: "hello@example.com", address_line: "12 Rizal Street", business_hours: "Mon-Sat, 8:00 AM - 6:00 PM", tagline: "Same-day aircon cleaning and repair in Marikina",
    about: "Family-run shop with 8 years of experience in split-type and window-type aircon.",
    coverage_areas: [{ city: "City of Marikina", barangays: ["Malanday", "Concepcion Uno", "Santo Niño"] }, { city: "City of Pasig", barangays: ["Kapitolyo"] }],
    service_rates: [{ id: "r1", name: "Split-type cleaning", price: 1200, unit: "per unit", description: "Indoor and outdoor unit" }, { id: "r2", name: "Window-type cleaning", price: 800, unit: "per unit", description: null }],
    ac_catalog: [{ id: "a1", brand: "Daikin", model: "D-Smart", type: "Split Type", hp: "1.5", inverter: true, price: 38500, description: "With basic installation" }],
  });
  await api("POST", "/business/logo", upload("logo", await logo(), "logo.png"));
  await api("POST", "/chart-of-accounts/seed-defaults", {});

  const person = (full_name, phone, barangay, pin, extra = {}) => api("POST", "/customers", { customer_type: "person", full_name, phone, barangay, city: "City of Marikina", province: "Metro Manila", ...(pin && { latitude: pin[0], longitude: pin[1] }), ...extra });
  const ben = await person("Ben Aquino", "0917 000 0011", "Malanday", null);
  const cafe = await person("Grace Uy", "0917 000 0012", "Santo Niño", null, { customer_type: "company", company_name: "Riverside Cafe", address_line: "8 River Road", payment_terms: "30 days" });
  const felix = await person("Felix Lim", "0917 000 0013", "Santo Niño", [14.6385, 121.0965]);
  const ella = await person("Ella Torres", "0917 000 0014", "Concepcion Uno", [14.6498, 121.1035]);
  const ana = await person("Ana Dela Cruz", "0917 000 0015", "Malanday", [14.6505, 121.0935], { address_line: "24 Mabini Street", email: "ana@example.com" });
  const unit = (customer, brand, model, unit_type, horsepower, is_inverter, room_location, serial_number, months) => api("POST", `/customers/${customer.id}/units`, { brand, model, unit_type, horsepower, is_inverter, room_location, serial_number, install_date: day(-30 * months) });
  const kolin = await unit(ben, "Kolin", "Quad", "window", 1, false, "Bedroom", "KQ-10231", 30);
  const cassette = await unit(cafe, "Carrier", "Optima", "cassette", 3, true, "Dining area", "CO-77120", 14);
  const lg = await unit(felix, "LG", "Dual Cool", "split", 2, true, "Living room", "LG-55018", 20);
  const pana = await unit(ella, "Panasonic", "Aero", "split", 1, true, "Bedroom", "PA-33907", 11);
  await unit(ana, "Panasonic", "Deluxe", "window", 1, false, "Bedroom", "PD-20894", 26);
  const daikin = await unit(ana, "Daikin", "D-Smart", "split", 1.5, true, "Living room", "DS-48213", 13);
  const log = (u, service_type, when, next, extra = {}) => api("POST", `/units/${u.id}/service-logs`, { service_date: day(when), service_type, status: "completed", technician_name: "Jun Ramos", next_pms_due_date: next === null ? null : day(next), ...extra });
  await log(kolin, "repair", -40, null, { technician_name: "Leo Cruz", parts_used: "Run capacitor 35uF", remarks: "Replaced the capacitor. Unit starts normally." });
  await log(lg, "freon_charging", -21, 160, { freon_type: "R32", freon_used_kg: 0.6, remarks: "Fixed a small leak at the flare nut before charging." });
  await log(pana, "cleaning", -168, 12, { remarks: "Drain line flushed." });
  await log(cassette, "pms", 0, null, { status: "scheduled", technician_name: "Leo Cruz" });
  const cleaned = await log(daikin, "pms", -186, -6, { parts_used: "Drain hose, 2 m", remarks: "Cleaned the indoor and outdoor unit. Cooling is normal." });

  const invoice = (customer, issue, due, items, extra = {}) => api("POST", "/invoices", { customer_id: customer.id, document_type: "invoice", status: "issued", issue_date: day(issue), due_date: due === null ? null : day(due), items, ...extra });
  const line = (item_type, description, quantity, unit_price, extra) => ({ item_type, description, quantity, unit_price, ...extra });
  const pay = (inv, amount, method, when, extra) => api("POST", `/invoices/${inv.id}/payments`, { amount, method, payment_date: day(when), idempotency_key: randomUUID(), ...extra });
  await invoice(cafe, -105, -75, [line("service", "Cassette unit repair", 1, 6800)]);
  await invoice(felix, -52, -45, [line("service", "Freon recharge, R32", 1, 2500), line("parts", "R32 refrigerant, 0.6 kg", 1, 900)]);
  const i3 = await invoice(ben, -20, -13, [line("service", "Window-type repair", 1, 1500), line("parts", "Run capacitor 35uF", 1, 650)]);
  await pay(i3, 2150, "cash", -18, { or_number: "OR-0101" });
  const i4 = await invoice(ella, -19, -12, [line("unit_sale", "Daikin D-Smart 1.5 HP, split type", 1, 38500), line("service", "Installation", 1, 5500)]);
  await pay(i4, 20000, "bank_transfer", -19, { reference_number: "BT-88120", or_number: "OR-0102" });
  await pay(i4, 10000, "gcash", -3, { reference_number: "GC-55310", or_number: "OR-0103" });
  const extra = await invoice(ben, -2, 5, [line("service", "Window-type cleaning", 1, 800)], { document_type: "job_order" });
  await api("PATCH", `/invoices/${extra.id}/status`, { status: "void", reason: "Wrong customer" });
  const i6 = await invoice(ana, 0, 7, [line("service", "Split-type cleaning", 2, 1200, { discount_amount: 200, customer_unit_id: daikin.id, service_log_id: cleaned.id }), line("parts", "Drain hose, 2 m", 1, 300)]);

  const quote = (body) => api("POST", "/quotations", { quote_date: day(-1), valid_until: day(29), signatory_name: "Maria Santos", signatory_title: "Owner", ...body });
  const maintenance = {
    quotation_type: "maintenance", intro_text: "Thank you for your interest in our aircon maintenance service. We are pleased to submit our offer below.",
    service_rates: [{ description: "Cassette type cleaning", unit_label: "Per Unit", unit_rate: 2500 }], inclusions: ["Cleaning of indoor and outdoor units", "Check of freon pressure"], terms: ["Payment within 30 days", "Parts are billed separately"],
  };
  const q1 = await quote({ ...maintenance, status: "approved", customer_id: felix.id, client_name: "Felix Lim", client_address: "Santo Niño, City of Marikina", subject: "Yearly cleaning of 1 split-type unit", items: [line("", "Split-type cleaning, 4 visits", 4, 1200)] });
  await api("POST", `/quotations/${q1.id}/convert`, {});
  const q2 = await quote({ quotation_type: "repair", status: "draft", customer_id: ana.id, client_name: "Ana Dela Cruz", client_address: "24 Mabini Street, Malanday, City of Marikina", subject: "Repair of Daikin D-Smart split-type unit", intro_text: "We checked the unit and found the problems shown in the photos. Our repair offer is below.", items: [line("", "Replace the fan motor", 1, 3800), line("", "Repair the leaking drain pan", 1, 1200)], terms: ["30 days warranty on labor"] });
  await api("POST", `/quotations/${q2.id}/attachments`, upload("photo", await unitPhoto(`<path d="M300 344c-10 50-40 70-20 110M420 344c14 60-20 80-6 130" stroke="#38bdf8" stroke-width="14" fill="none" stroke-linecap="round"/>`), "leak.png", { caption: "Water leaking from the drain pan" }));
  await api("POST", `/quotations/${q2.id}/attachments`, upload("photo", await unitPhoto(`<path d="M430 160l40 70-34 40 46 100" stroke="#dc2626" stroke-width="8" fill="none"/>`), "crack.png", { caption: "Cracked cover" }));
  const q3 = await quote({ ...maintenance, status: "sent", customer_id: cafe.id, client_name: "Riverside Cafe", client_address: "8 River Road, Santo Niño, City of Marikina", subject: "Quarterly maintenance of 3 cassette units", items: [line("", "Cassette type cleaning, 3 units", 3, 2500)] });

  const bank = (body) => api("POST", "/bank-accounts", { is_active: true, ...body });
  const savings = await bank({ bank_name: "Sample Bank", account_name: "Cool Breeze Aircon", account_type: "savings", account_last4: "4821", notes: "Main account for collections" });
  await bank({ bank_name: "GCash", account_name: "Maria Santos", account_type: "e_wallet", account_last4: "4567" });
  await bank({ bank_name: "Old Town Bank", account_name: "Cool Breeze Aircon", account_type: "checking", account_last4: "9034", is_active: false });
  const month = Math.min(3, Number(day(0).slice(8)) - 1);
  const spend = (category, description, supplier_name, amount, when, more) => api("POST", "/expenses", { category, description, supplier_name, amount, expense_date: day(-when), payment_method: "cash", ...more });
  await spend("overhead", "Shop electricity bill", "Sample Power Co.", 3200, month, { payment_method: "bank_transfer", bank_account_id: savings.id, reference_number: "BT-90311" });
  await spend("fuel_field_ops", "Service van diesel", "Sample Fuel Station", 1500, Math.min(1, month));
  const parts = await spend("cogs_parts", "Capacitors and R32 refrigerant", "Sample Supply", 4850, 0, { payment_method: "bank_transfer", bank_account_id: savings.id, reference_number: "BT-90342" });
  await api("POST", `/expenses/${parts.id}/receipt`, upload("receipt", await receipt(), "receipt.png"));

  const ask = (full_name, phone, city, barangay, service_type, days, message) => call("POST", `/public/businesses/${SLUG}/inquiries`, { full_name, phone, city, barangay, service_type, preferred_date: day(days), message, consent_given: true });
  const converted = await ask("Hana Reyes", "0917 000 0021", "City of Marikina", "Malanday", "cleaning", 2, "Two split-type units.");
  const dino = await ask("Dino Garcia", "0917 000 0022", "City of Pasig", "Kapitolyo", "installation", 5, "New 1.5 HP unit for the bedroom.");
  await ask("Carla Mendoza", "0917 000 0023", "City of Marikina", "Concepcion Uno", "repair", 1, "Aircon is leaking water inside the room.");
  await api("POST", `/inquiries/${converted.id}/convert`, {});
  await api("PATCH", `/inquiries/${dino.id}/status`, { status: "contacted" });

  return { slug: SLUG, tokens: { shop: t, super: root }, ids: { ana: ana.id, daikin: daikin.id, cafe: cafe.id, invoice: i6.id, partial: i4.id, repair: q2.id, maintenance: q3.id, arctic, frost, metro, shop: shopId } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  drop();
  rmSync(HOME, { recursive: true, force: true });
  if (process.argv[2] === "up") {
    for (const dir of ["uploads", "mail"]) mkdirSync(join(HOME, dir), { recursive: true });
    php("bin/migrate.php", "up");
    const stop = await startApi();
    try {
      writeFileSync(STATE, JSON.stringify(await seed()));
    } finally {
      stop();
    }
    console.log("Practice system ready.");
  } else console.log("Practice system removed.");
}
