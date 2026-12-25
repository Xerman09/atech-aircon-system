/** Issuing a subscription bill, recording its payment and reading the totals. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, root }) => {
  await size(phone ? 390 : 700, 2600);
  const issue = button(/^Issue Subscription Bill/).first();
  await open(`${root}/revenue`, issue);
  const totals = page.locator("section[aria-label='Subscription profit and unpaid summary']");
  await shot("start", [[1, issue, true]], { from: issue, pad: 24 });
  await issue.click();
  const save = button("Issue Invoice");
  await shot("bill", [[2, pick("Client Business")], [3, pick("Subscription Tier")], [4, field("bill-period-start")], [4, field("bill-period-end")], [5, field("bill-issue-date")], [5, field("bill-due-date")], [6, field("bill-amount")], [7, save, true]], { from: panel, across: panel, pad: 0 });
  await panel.getByLabel("Close issue bill dialog").click();
  const tab = page.getByRole("tab", { name: /^Subscription Bills/ });
  await tab.click();
  const row = page.locator("article", { has: page.getByRole("button", { name: "Record Payment" }) }).first();
  await shot("open", [[8, tab, true], [9, row.getByRole("button", { name: /^Record Payment/ }), true]], { from: tab, to: row, across: page.locator("section[aria-label='Subscription invoices ledger']") });
  await row.getByRole("button", { name: /^Record Payment/ }).click();
  await shot("pay", [[10, field("pay-date")], [10, field("pay-amount")], [11, pick("Payment Method")], [11, field("pay-ref")], [11, field("pay-or")], [12, button(/^Post Payment/), true]], { from: panel, across: panel, pad: 0 });
  await panel.getByLabel("Close record payment dialog").click();
  const card = (name) => totals.getByText(name, { exact: true });
  await shot("totals", [[13, card("Subscription Profit Collected")], [14, card("Unpaid Client Balances")], [14, card("Overdue Past-Due Balances")], [15, card("Expected Monthly Fees")]], { from: totals });
};

const manual = { height: 1200, as: "super", take };
export default manual;
