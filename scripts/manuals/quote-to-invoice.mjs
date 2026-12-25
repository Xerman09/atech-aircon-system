/** Printing a quotation, marking its answer and turning it into an invoice. */
const take = async ({ page, open, shot, pick, button, panel, size, phone, admin }) => {
  await size(1280, 1400);
  await open(`${admin}/quotations`, page.getByText("QTN-2026-0003"));
  const row = (no) => page.locator("tr", { hasText: no });
  const sent = row("QTN-2026-0003");
  /** The end of a row: from the status, or only its buttons on a phone. */
  const end = (r) => ({ from: r, to: r.getByRole("button", { name: "Edit" }), across: phone ? r.locator("td").last() : [r.locator("td").nth(2), r.locator("td").last()], pad: 0, below: 14 });
  await shot("open", [[1, sent.getByRole("button", { name: /Preview/ }), true]], end(sent));
  await shot("convert", [[4, sent.getByRole("button", { name: /To Invoice/ }), true]], end(sent));
  const done = row("QTN-2026-0001");
  await shot("done", [[5, done.getByRole("link")]], { from: done, across: [done.locator("td").nth(1), done.locator("td").nth(phone ? 2 : 3)], pad: 0 });
  await size(phone ? 390 : 700, 1800);
  await sent.getByRole("button", { name: /Preview/ }).click();
  await shot("print", [[2, button("Print / Save as PDF"), true]], { from: panel, to: panel.getByText("TOTAL", { exact: true }).first(), across: panel, pad: 0, below: 24 });
  await panel.getByLabel("Close preview").click();
  await sent.getByRole("button", { name: "Edit" }).click();
  await shot("status", [[3, pick("Status").last()]], { from: pick("Status").last(), to: pick("Status").last().locator("xpath=.."), across: panel });
};

const manual = { height: 900, take };
export default manual;
