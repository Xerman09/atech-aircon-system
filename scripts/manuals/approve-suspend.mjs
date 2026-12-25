/** Checking, approving and suspending a shop. */
const take = async ({ page, open, shot, field, button, panel, size, phone, root }) => {
  await size(phone ? 390 : 700, 1800);
  await open(`${root}/businesses`, page.locator("article", { hasText: "Northside Cooling" }));
  const card = (name) => page.locator("article", { hasText: name });
  const waiting = card("Northside Cooling");
  const act = (c, name) => c.getByRole("button", { name });
  await shot("check", [[1, act(waiting, /^Inspect/), true]], { from: waiting });
  await act(waiting, /^Inspect/).click();
  await shot("details", [[2, panel.getByText("Owner", { exact: false }).first()], [3, panel.getByText("Open Storefront"), true]], { from: panel, across: panel, pad: 0 });
  await panel.getByLabel("Close details modal").click();
  await shot("approve", [[4, act(waiting, /^Approve/), true]], { from: waiting });
  const active = card("Arctic Air");
  await shot("start", [[5, act(active, /^Suspend/), true]], { from: active });
  await act(active, /^Suspend/).click();
  await page.locator("#suspend-reason").fill("Unpaid subscription");
  await shot("suspend", [[6, field("suspend-reason")], [7, button("Confirm suspend"), true]], { from: panel, across: panel, pad: 0 });
  await button("Cancel").click();
  const off = card("Metro Chill");
  await shot("back", [[8, act(off, /^Reactivate/), true]], { from: off });
};

const manual = { height: 1200, as: "super", take };
export default manual;
