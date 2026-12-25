/** Adding, editing and removing a bank account. */
const take = async ({ page, open, shot, field, pick, button, size, phone, admin }) => {
  await size(phone ? 390 : 700, 1400);
  await open(`${admin}/bank-accounts`, page.getByText("Sample Bank").first());
  const add = button("Add bank account");
  await shot("start", [[1, add, true]], { from: add, pad: 24 });
  await add.click();
  const form = page.locator("dialog[open]");
  await form.locator("input[id$='-bank']").fill("Sample Bank");
  await form.locator("input[id$='-name']").fill("Cool Breeze Aircon");
  const save = button("Save account");
  await shot("form", [[2, field("-bank")], [3, field("-name")], [4, pick("Account type")], [5, field("-last4")], [6, field("-notes")], [7, save, true]], { from: form, across: form, pad: 0 });
  await form.getByLabel("Close").click();
  const edit = button(/^Edit Sample Bank/);
  const card = edit.locator("xpath=ancestor::*[self::li or self::article][1]");
  await shot("card", [[8, edit, true], [9, button(/^Remove Sample Bank/), true]], { from: card });
};

const manual = { height: 900, take };
export default manual;
