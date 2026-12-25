/** Units of one customer: the pop-up, the add form and the full page. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, ids, admin }) => {
  await size(phone ? 390 : 700, 1800);
  await open(`${admin}/customers`, page.getByText("Ana Dela Cruz"));
  const ana = page.locator("article", { hasText: "Ana Dela Cruz" });
  const manage = ana.getByRole("button", { name: /Manage AC Units/ });
  await shot("open", [[1, manage, true]], { from: ana });
  await manage.click();
  await panel.getByText("Daikin D-Smart").first().waitFor();
  const add = panel.getByRole("button", { name: "Add AC Unit" });
  const daikin = panel.locator("article", { hasText: "Daikin D-Smart" });
  await shot("list", [[2, add, true], [3, daikin.getByRole("button", { name: "Edit" }), true]], { from: panel, to: daikin, across: panel, pad: 0, below: 16 });
  await add.click();
  await page.locator("#modal-unit-brand").fill("Carrier");
  await shot("add", [[4, field("modal-unit-brand")], [4, field("modal-unit-model")], [5, pick("Unit Type")], [5, field("modal-unit-hp")], [6, field("modal-unit-room")], [7, field("modal-unit-serial")], [7, page.locator("label", { hasText: "Install Date" })], [8, panel.getByText("Inverter AC unit"), true], [9, button("Register Unit"), true]], { from: panel.getByText("Register New AC Unit"), to: button("Register Unit"), across: panel });
  await shot("more", [[10, panel.getByRole("link", { name: /Open full AC registry/ })]], { from: panel.getByRole("link", { name: /Open full AC registry/ }), to: panel, across: panel, pad: 24, below: 0 });
  await open(`${admin}/customers/${ids.ana}`, page.getByText("Panasonic Deluxe"));
  const unit = page.locator("article", { hasText: "Panasonic Deluxe" });
  await shot("page", [[11, unit.getByRole("button", { name: /Edit Unit/ }), true], [12, unit.getByRole("button", { name: /^Remove/ }), "corner"]], { from: unit });
};

const manual = { height: 900, take };
export default manual;
