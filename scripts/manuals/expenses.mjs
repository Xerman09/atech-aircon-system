/** Recording an expense and finding it again. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, admin }) => {
  await size(phone ? 390 : 700, 2600);
  await open(`${admin}/expenses`, button(/^Record Expense/));
  const add = button(/^Record Expense/);
  await shot("start", [[1, add, true]], { from: add, pad: 24 });
  await add.click();
  await page.locator("input[id$='-desc']").fill("R32 refrigerant, 2 tanks");
  await page.locator("input[id$='-amount']").fill("7800");
  await shot("what", [[2, field("-date")], [3, pick("Expense Category").last()], [4, pick("Chart of Accounts (GL Account)")], [5, field("-desc")], [6, field("-supplier")], [6, field("-subcat")]], { from: panel, to: page.locator("input[id$='-subcat']"), across: panel, pad: 0, below: 20 });
  const save = button("Save Expense");
  await shot("paid", [[7, field("-amount")], [8, pick("Payment Method Used")], [8, pick("Paid from")], [9, field("-ref")], [10, panel.getByText("Click to choose image or drag & drop here"), true], [11, save, true]], { from: field("-amount"), to: save, across: panel, below: 24 });
};

const manual = { height: 900, take };
export default manual;
