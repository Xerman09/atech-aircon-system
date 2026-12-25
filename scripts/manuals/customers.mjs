/** The customer list and the form that adds one. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 700, 2000);
  await open(`${admin}/customers`, page.getByText("Ana Dela Cruz"));
  const add = button("Add Customer");
  await shot("list", [[1, field("cust-search")], [2, add, true]], { from: field("cust-search"), to: add, pad: 20 });
  await add.click();
  await page.locator("#cust-full-name").fill("Liza Navarro");
  await page.locator("#cust-phone").fill("0917 000 0031");
  await page.waitForTimeout(1500);
  await shot("who", [[3, page.getByRole("button", { name: "Company", exact: true }), true], [4, field("cust-full-name")], [5, field("cust-phone")], [5, field("cust-email")], [6, field("cust-address")], [6, pick("Province / Metro Manila")], [6, pick("City / Municipality")], [6, pick(/^Barangay$/)]], { from: panel, to: pick(/^Barangay$/).locator("xpath=.."), across: panel, pad: 0, below: 16 });
  const save = button("Create customer");
  await shot("save", [[7, pick("Payment Terms")], [8, field("cust-notes")], [9, save, true]], { from: pick("Payment Terms"), to: panel, across: panel, below: 0 });
  await page.getByRole("dialog").getByRole("button", { name: /close/i }).first().click().catch(() => page.keyboard.press("Escape"));
  const ana = page.locator("article", { hasText: "Ana Dela Cruz" });
  await shot("card", [[10, ana.getByText("CUST-0005")], [11, ana.getByRole("button", { name: /Manage AC Units/ }), true], [12, ana.getByRole("button", { name: /Update Pin/ }), true]], { from: ana });
};

const manual = { height: 900, take };
export default manual;
