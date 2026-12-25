/** Opening, printing, issuing and voiding an invoice. */
const take = async ({ page, open, shot, button, panel, size, phone, admin }) => {
  await size(1280, 1500);
  await open(`${admin}/invoices`, page.getByText("INV-2026-0006"));
  const row = (no) => page.locator("tr", { hasText: no });
  const view = (no) => row(no).getByRole("button", { name: /View/ });
  const r = row("INV-2026-0006");
  await shot("open", [[1, view("INV-2026-0006"), true]], { from: r, to: view("INV-2026-0006"), across: phone ? r.locator("td").last() : [r.locator("td").nth(3), r.locator("td").last()], pad: 0, below: 14 });
  await size(phone ? 390 : 700, 1800);
  await view("INV-2026-0006").click();
  const print = button("Print Service Charge Invoice");
  await print.waitFor();
  const cancel = panel.getByRole("button", { name: "Void Document" });
  await shot("view", [[2, print, true]], { from: panel, across: panel, pad: 0 });
  await shot("void", [[5, cancel, true]], { from: cancel, to: panel, across: panel, pad: 20, below: 0 });
  await print.click();
  const paper = panel.last();
  await shot("print", [[3, button("Print / Save as PDF"), true]], { from: paper, to: paper.getByText("DETAILS OF SERVICES AND CHARGES"), across: paper, pad: 0, below: 82 });
  await paper.getByRole("button", { name: /close/i }).click();
  await panel.getByLabel("Close details").click();
  await view("INV-2026-0007").click();
  const issue = button("Issue Document");
  await print.waitFor();
  await shot("draft", [[4, issue, true]], { from: issue, to: panel, across: panel, pad: 20, below: 0 });
};

const manual = { height: 900, take };
export default manual;
