/** Creating a job order or invoice. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 900, 3800);
  await open(`${admin}/invoices`, page.getByText("INV-2026-0007"));
  const add = button("Create Job Order / Invoice");
  await shot("start", [[1, add, true]], { from: add, pad: 24 });
  await add.click();
  await shot("bill", [[2, pick(/^Customer$/)], [3, pick("Document Type").last()], [4, pick("Initial Status")], [5, field("-issue-date")], [5, field("-due-date")], [6, field("-tax-amount")]], { from: panel, to: page.locator("input[id$='-tax-amount']"), across: panel, pad: 0, below: 20 });
  await page.locator("input[id*='-line-desc-0']").fill("Split-type cleaning, 1.5 HP");
  await page.locator("input[id*='-line-qty-0']").fill("2");
  await page.locator("input[id*='-line-price-0']").fill("1200");
  await button("Add Parts / Freon").click();
  await page.locator("input[id*='-line-desc-1']").fill("Run capacitor 35uF");
  await page.locator("input[id*='-line-price-1']").fill("650");
  await shot("lines", [[7, button("Add AC Unit Sale"), true], [7, button("Add Servicing"), true], [7, button("Add Parts / Freon"), true], [8, page.locator("label[for$='-line-desc-0']")], [8, page.locator("label[for$='-line-price-0']")], [9, page.locator("label[for$='-line-disc-0']")]], { from: panel.getByText("Billable Line Items"), to: page.locator("input[id*='-line-disc-1']"), across: panel, below: 24 });
  const save = panel.getByRole("button", { name: /^Save / });
  await shot("save", [[10, field("-notes")], [11, panel.getByText("Initial AR Balance Due")], [12, save, true]], { from: field("-notes"), to: save, across: panel, below: 24 });
};

const manual = { height: 900, take };
export default manual;
