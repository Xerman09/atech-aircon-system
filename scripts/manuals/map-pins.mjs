/** Pinning a customer on the map and opening directions. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 700, 2000);
  await open(`${admin}/customers`, page.getByText("Ana Dela Cruz"));
  const hana = page.locator("article", { hasText: "Hana Reyes" });
  await shot("start", [[1, hana.getByText("No map pin")], [2, hana.getByRole("button", { name: /Edit & Geotag/ }), true]], { from: hana });
  const ana = page.locator("article", { hasText: "Ana Dela Cruz" });
  await ana.getByRole("button", { name: /Update Pin/ }).click();
  await panel.locator(".leaflet-tile-loaded").first().waitFor();
  await page.waitForTimeout(1500);
  const title = page.getByText("Service Location Geotag (OpenStreetMap)");
  const save = panel.getByRole("button", { name: /Save/ }).last();
  await shot("pin", [[3, button("Get Current Location"), true], [4, panel.locator(".leaflet-marker-icon").first(), "corner"], [5, field("cust-lat")], [5, field("cust-lng")], [6, button("Clear Pin"), true]], { from: title, to: button("Clear Pin"), across: panel });
  await shot("save", [[7, save, true]], { from: save, to: panel, across: panel, pad: 20, below: 0 });
  await page.keyboard.press("Escape");
  if (await panel.count()) await panel.getByRole("button", { name: /Cancel/ }).click();
  await shot("go", [[8, ana.getByRole("link", { name: /Navigate/ }), true]], { from: ana });
  await shot("missing", [[9, pick("Geotag Status")]], { from: pick("Geotag Status"), to: pick("Geotag Status").locator("xpath=..") });
};

const manual = { height: 900, map: true, take };
export default manual;
