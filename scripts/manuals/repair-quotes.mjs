/** A repair quotation and its photos. */
const take = async ({ page, open, shot, field, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 700, 3800);
  await open(`${admin}/quotations`, page.getByText("QTN-2026-0002"));
  const add = button("New Repair Quote");
  await shot("start", [[1, add, true]], { from: add, to: button("New Quotation"), pad: 24 });
  await add.click();
  await page.locator("input[id$='-client']").fill("Ana Dela Cruz");
  await shot("work", [[2, page.locator("input[id$='-client']"), "corner"], [3, field("-subject")], [3, field("-intro")], [4, page.getByPlaceholder("Description (e.g. Wall Mounted Split Type)"), "corner"], [5, page.getByLabel("Item 1 unit price"), "corner"]], { from: field("-client"), to: page.getByLabel("Item 1 unit price"), across: panel, below: 24 });
  await shot("add", [[6, panel.getByText("Attach Photo(s)").first()], [7, field("-photo-cap")]], { from: panel.getByText("Inspection / Damage Photos"), to: page.locator("input[id$='-photo-cap']"), across: panel, below: 24 });
  await panel.getByLabel("Close modal").click();
  await page.locator("tr", { hasText: "QTN-2026-0002" }).getByRole("button", { name: "Edit" }).click();
  const photos = panel.locator("img[src*='attachments']");
  await photos.nth(1).waitFor();
  await photos.evaluateAll((all) => Promise.all(all.map((e) => e.decode())));
  await shot("photos", [[8, panel.getByLabel(/^Remove .*(png|jpg|webp)/).first(), "before"]], { from: photos.first(), to: panel.getByLabel(/^Remove .*(png|jpg|webp)/).last(), across: panel, pad: 24 });
};

const manual = { height: 900, take };
export default manual;
