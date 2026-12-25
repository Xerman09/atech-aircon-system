/** A maintenance quotation, from the button to the save. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 700, 3800);
  await open(`${admin}/quotations`, page.getByText("QTN-2026-0003"));
  const add = button("New Quotation");
  await shot("start", [[1, add, true]], { from: button("New Repair Quote"), to: add, pad: 24 });
  await add.click();
  await page.locator("input[id$='-client']").fill("Riverside Cafe");
  await page.locator("input[id$='-address']").fill("8 Riverbanks Avenue, Barangka, Marikina");
  await shot("client", [[2, field("-valid")], [3, pick("Status").last()], [4, pick("Link Existing Customer"), true], [5, field("-client")], [5, field("-address")]], { from: field("-qdate"), to: page.locator("input[id$='-address']"), across: panel });
  await shot("rates", [[6, page.getByLabel("Item 1 quantity"), "corner"], [6, page.getByLabel("Item 1 unit price"), "corner"], [7, button("Add Item"), true], [8, panel.getByText("TOTAL", { exact: true }), "before"], [9, panel.getByText("SERVICE RATE (Optional Reference)"), true]], { from: page.getByLabel("Rate table heading"), to: page.getByLabel(/^Remove service rate/).last(), across: panel });
  const save = button("Save & Preview Quotation");
  await shot("finish", [[10, field("-inclusions")], [10, field("-terms")], [11, field("-sig-name")], [12, save, true]], { from: field("-inclusions"), to: save, across: panel });
};

const manual = { height: 900, take };
export default manual;
