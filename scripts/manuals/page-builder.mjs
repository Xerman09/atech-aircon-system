/** The drag and drop builder: toolbar, adding a block, editing it and changing the order. */
const take = async ({ page, open, shot, field, button, admin }) => {
  await open(`${admin}/settings`, page.getByRole("tab", { name: /Page Builder/ }));
  const mode = page.getByRole("tab", { name: /Page Builder/ });
  await mode.click();
  const tools = page.getByRole("heading", { name: "Visual Website Canvas" });
  const publish = button("Publish Layout");
  await shot("tools", [[1, mode, true], [2, page.getByRole("group", { name: "Preview viewport size" }).getByRole("button").last(), true], [3, button("Clean Preview"), true]], { from: mode, to: publish, below: 24 });
  const tab = (name) => page.getByRole("tab", { name, exact: true });
  const panels = page.getByRole("tablist", { name: "Builder sidebar panels" });
  const promo = page.getByRole("button", { name: /^Promo Banner/ }).first();
  await shot("add", [[4, tab("Add"), true], [5, promo.locator("span.truncate")]], { from: panels, to: page.getByRole("button", { name: /^FAQ Accordion/ }).first() });
  await promo.click();
  await field("block-heading").waitFor();
  await page.locator("#block-heading").fill("Rainy season cleaning promo");
  await shot("edit", [[6, tab("Edit"), true], [7, field("block-heading")], [7, field("block-body")], [8, page.getByText("Visual Style")]], { from: panels, to: page.getByRole("button", { name: "Clean Card" }) });
  await tab("Layers").click();
  const rows = page.getByRole("list", { name: "Storefront page blocks" });
  const last = rows.getByRole("button", { name: /^Move Promo Banner up/ });
  await shot("order", [[9, tab("Layers"), true], [10, last, "before"]], { from: panels, to: rows });
  await shot("publish", [[11, publish, true]], { from: tools, to: publish, below: 24 });
};

const manual = { height: 900, take };
export default manual;
