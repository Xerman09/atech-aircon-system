/** Posting a payment on an open bill. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 700, 2000);
  await open(`${admin}/payments`, button("Post AR Payment"));
  const add = button("Post AR Payment");
  await shot("start", [[1, add, true]], { from: add, pad: 24 });
  await add.click();
  await page.locator("input[id$='-amount']").fill("1000");
  await shot("amount", [[2, pick("Open Bill / Invoice")], [3, pick("Payment Method").last()], [3, field("-payment-date")], [4, page.getByRole("button", { name: /^Pay Full/ }), true], [5, field("-or")], [6, field("-ref")]], { from: panel, to: page.locator("input[id$='-ref']"), across: panel, pad: 0, below: 20 });
  const save = panel.getByRole("button", { name: /^Post Payment/ });
  await shot("post", [[7, field("-notes")], [8, panel.getByText(/Projected Balance After Posting/), true], [9, save, true]], { from: field("-notes"), to: save, across: panel, below: 24 });
  await panel.getByLabel("Close payment modal").click();
  await size(1280, 1500);
  await open(`${admin}/invoices`, page.getByText("INV-2026-0006"));
  const row = page.locator("tr", { hasText: "INV-2026-0006" });
  await shot("row", [[10, row.getByRole("button", { name: /Post Payment/ }), true]], { from: row, to: row.getByRole("button", { name: /View/ }), across: phone ? row.locator("td").last() : [row.locator("td").nth(3), row.locator("td").last()], pad: 0, below: 14 });
};

const manual = { height: 900, take };
export default manual;
