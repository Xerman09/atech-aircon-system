/** Setting the next maintenance date and finding units that are due. */
const take = async ({ page, open, shot, field, button, panel, size, phone, ids, admin }) => {
  await size(phone ? 390 : 700, 2000);
  await open(`${admin}/customers/${ids.ana}`, page.getByText("Panasonic Deluxe"));
  await page.locator("article", { hasText: "Panasonic Deluxe" }).getByRole("button", { name: /Log Service/ }).click();
  await page.getByText("No past services recorded for this unit yet.").waitFor();
  const next = page.locator("#svc-next-pms");
  await shot("set", [[1, field("svc-next-pms"), true], [2, button("+6 Months"), true]], { from: field("svc-next-pms"), to: next, across: panel, pad: 20 });
  await open(`${admin}/services`, page.getByText("Ben Aquino"));
  const due = button("PMS Due / Overdue (30 Days)");
  const late = button("Overdue Only");
  await shot("filters", [[3, due, true], [4, late, true], [5, button("Upcoming Scheduled PMS"), true]], { from: button("All Service Logs"), to: button("Upcoming Scheduled PMS") });
  await due.click();
  await page.getByText("Ben Aquino").waitFor({ state: "hidden" });
  const ana = page.locator("article", { hasText: "Ana Dela Cruz" });
  await shot("due", [[6, ana.getByText(/PMS Overdue/)], [7, ana.getByRole("link", { name: /Open Customer Units/ }), true]], { from: ana });
};

const manual = { height: 900, take };
export default manual;
