/** The AR aging report. */
const take = async ({ page, open, shot, field, pick, size, phone, admin }) => {
  await size(phone ? 390 : 700, 1800);
  await open(`${admin}/reports/ar-aging`, page.locator("table tbody tr"));
  const late = page.getByRole("button", { name: /60\+/ }).first();
  const total = page.getByRole("button", { name: /Total/ }).first();
  await shot("cards", [[1, total, "corner"], [2, page.getByRole("button", { name: /Current/ }).first(), "corner"], [3, page.getByRole("button", { name: /1–30/ }).first(), "corner"], [3, page.getByRole("button", { name: /31–60/ }).first(), "corner"], [3, late, "corner"]], { from: total, to: late });
  await shot("filters", [[4, field("-asof")], [5, pick("Overdue Bracket")], [6, field("-search")]], { from: field("-asof"), to: page.locator("input[id$='-search']"), below: 24 });
  await size(phone ? 390 : 1100, 1800);
  const table = page.locator("table");
  const head = table.locator("th");
  if (phone) await table.evaluate((t) => { t.parentElement.scrollLeft = t.parentElement.scrollWidth; });
  await shot("list", [[7, head.last(), "before"]], { from: table, across: table, pad: 0 });
};

const manual = { height: 900, take };
export default manual;
