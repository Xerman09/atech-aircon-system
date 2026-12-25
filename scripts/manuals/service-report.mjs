/** The printable Service Report. */
const take = async ({ page, open, shot, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 700, 2600);
  await open(`${admin}/services`, page.getByText("Ben Aquino"));
  const ana = page.locator("article", { hasText: "Ana Dela Cruz" });
  const print = ana.getByRole("button", { name: /Print Service Report/ });
  await shot("open", [[1, print, true]], { from: ana });
  await print.click();
  await panel.getByText("SERVICE REPORT", { exact: true }).waitFor();
  const works = panel.getByText("SERVICE DETAILS | WORKS PERFORMED");
  await shot("check", [[2, panel.getByText("SERVICE REPORT", { exact: true })], [3, works], [4, panel.getByText("Others:"), true]], { from: panel.locator("article"), to: panel.getByText("Others:"), across: panel });
  await shot("result", [[5, panel.getByText("UNIT CONDITION | AFTER SERVICE")], [6, panel.getByText("NOTES / RECOMMENDATIONS")], [7, panel.getByText("TECHNICIAN SIGNATURE")]], { from: panel.getByText("UNIT CONDITION | AFTER SERVICE"), to: panel.locator("footer"), across: panel, pad: 20 });
  const pdf = button("Print / Save as PDF");
  await shot("print", [[8, pdf, true]], { from: panel, to: pdf, across: panel, pad: 0, below: phone ? 40 : 18 });
};

const manual = { height: 900, take };
export default manual;
