/** Logging a service on a unit, then finding it in the service history. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, ids, admin }) => {
  await size(phone ? 390 : 700, 2000);
  await open(`${admin}/customers/${ids.ana}`, page.getByText("Panasonic Deluxe"));
  const unit = page.locator("article", { hasText: "Panasonic Deluxe" });
  await shot("start", [[1, unit.getByRole("button", { name: /Log Service/ }), true]], { from: unit });
  await unit.getByRole("button", { name: /Log Service/ }).click();
  await page.getByText("No past services recorded for this unit yet.").waitFor();
  await page.locator("#svc-tech").fill("Jun Ramos");
  await page.locator("#svc-parts").fill("Run capacitor 35uF");
  await page.locator("#svc-remarks").fill("Cleaned the unit and replaced the capacitor. Cooling is normal.");
  const save = button("Save Service Log");
  await shot("job", [[2, field("svc-date")], [2, pick("Service Type")], [3, field("svc-tech")], [4, pick("Job Status")], [5, field("svc-parts")], [6, field("svc-freon-type")], [6, field("svc-freon-kg")]], { from: panel, to: page.locator("#svc-freon-kg"), across: panel, pad: 0, below: 16 });
  await shot("finish", [[7, field("svc-next-pms"), true], [8, field("svc-remarks")], [9, save, true]], { from: field("svc-next-pms"), to: save, across: panel });
  await open(`${admin}/services`, page.getByText("Ben Aquino"));
  await shot("find", [[10, field("svc-search")], [10, pick("Service Type")], [10, pick("Job Status")]], { from: field("svc-search"), to: pick("Job Status").locator("xpath=.."), pad: 20 });
};

const manual = { height: 900, take };
export default manual;
