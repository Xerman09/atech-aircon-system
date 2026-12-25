/** Coverage areas, service rates and the aircon catalog in Storefront settings, then the same things on the booking page. */
const take = async ({ page, open, shot, field, pick, button, site, admin }) => {
  await open(`${admin}/settings`, page.locator("#cov-city-0"));
  const heading = (name) => page.getByRole("heading", { name });
  await shot("coverage", [[1, button("Add city"), true], [2, field("cov-city-0")], [3, field("cov-brgy-0")]], { from: heading("Service Coverage Areas"), to: page.locator("#cov-brgy-0") });
  await shot("rates", [[4, button("Add service rate"), true], [5, field("rate-name-0")], [6, field("rate-price-0")], [6, field("rate-unit-0")], [7, field("rate-desc-0")]], { from: heading("Service Rates"), to: page.locator("#rate-desc-0") });
  const catalog = page.locator("section", { has: heading("AC Unit Catalog") });
  await shot("catalog", [[8, button("Add AC unit"), true], [9, field("unit-brand-0")], [9, field("unit-model-0")], [9, pick("Unit Type").last()], [9, field("unit-hp-0")], [10, field("unit-price-0")], [10, field("unit-desc-0")], [11, page.getByText("Inverter", { exact: true }), true]], { from: catalog, to: catalog, pad: 0 });
  const save = button("Save storefront settings");
  await shot("save", [[12, save, true]], { from: save, pad: 24 });
  await open(site, page.locator("#services"));
  await shot("result", [[13, page.locator("#services h3").first(), true]], { from: page.locator("#services") });
};

const manual = { height: 900, take };
export default manual;
