/** Finding, adding and editing accounts. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 700, 1800);
  await open(`${admin}/chart-of-accounts`, button("Add GL Account"));
  const add = button("Add GL Account");
  await shot("find", [[1, field("coa-search")], [2, pick("Account Category")], [3, add, true]], { from: field("coa-search"), to: add, pad: 20, below: 24 });
  await add.click();
  await page.locator("#coa-code").fill("6070");
  await page.locator("#coa-name").fill("Technician uniforms");
  const save = panel.getByRole("button", { name: /^Add GL account/ });
  await shot("form", [[4, field("coa-code")], [5, field("coa-name")], [6, pick("Account Category").last()], [7, panel.getByText(/^Normal Balance/).first()], [8, field("coa-subtype")], [8, field("coa-description")], [9, save, true]], { from: panel, across: panel, pad: 0 });
  await panel.getByLabel("Close modal").click();
  await size(1280, 1800);
  const row = page.locator("tbody tr").first();
  await shot("row", [[10, row.getByLabel(/^Edit GL/), "corner"]], { from: row, across: [row.locator("td").nth(phone ? 3 : 1), row.locator("td").last()], pad: 0 });
};

const manual = { height: 900, take };
export default manual;
