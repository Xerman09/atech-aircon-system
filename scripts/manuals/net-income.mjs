/** The sales, expense and net income report. */
const take = async ({ page, open, shot, field, button, size, phone, admin }) => {
  await size(phone ? 390 : 700, 2400);
  await open(`${admin}/reports/financials`, page.getByText(/^Profit & Loss Statement/));
  await shot("period", [[1, field("-from")], [1, field("-to")], [2, button("Accrual Basis (Billed)"), true], [3, button("Cash Basis (Collected)"), true]], { from: field("-from"), to: button("Cash Basis (Collected)"), below: 24 });
  const gross = page.getByText(/^Gross Sales \(/);
  await shot("totals", [[4, gross.first()], [5, page.getByText("Total Expenses", { exact: true }).first()], [6, page.getByText("Net Income (P&L)", { exact: true })], [7, page.getByText("Cash Comparison")]], { from: gross.first(), to: page.getByText("Total collected (Cash)"), pad: 24 });
  const sales = page.locator("section[aria-label='Sales breakdown report']");
  const spent = page.locator("section[aria-label='Expense breakdown report']");
  await shot("split", [[8, sales.locator("h2, h3").first()], [9, spent.locator("h2, h3").first()]], { from: sales, to: spent });
  const pnl = page.locator("section[aria-label='Profit and Loss statement']");
  await shot("statement", [[10, pnl.locator("h2, h3").first(), true]], { from: pnl });
};

const manual = { height: 900, take };
export default manual;
