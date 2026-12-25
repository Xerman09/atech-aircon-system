/** Editing a plan and the features it includes. */
const take = async ({ page, open, shot, field, button, panel, size, phone, root }) => {
  await size(phone ? 390 : 1000, 1400);
  await open(`${root}/plans`, page.locator("section[aria-label='Subscription plan summary'] article").first());
  const card = page.locator("section[aria-label='Subscription plan summary'] article", { has: page.getByRole("heading", { name: "Pro", exact: true }) });
  const edit = card.getByRole("button", { name: /^Edit Pro/ });
  await shot("card", [[1, edit, true]], { from: card });
  await edit.click();
  const tick = (name) => panel.locator("label", { hasText: name }).locator("span");
  await shot("form", [[2, field("tier-name")], [2, field("tier-tagline")], [3, field("tier-price")], [4, field("tier-users")], [5, tick("Allow custom logo"), true], [6, tick("own web address"), true], [7, button("Save plan settings"), true]], { from: panel, across: panel, pad: 0 });
  await panel.getByLabel("Close plan settings").click();
  if (phone) {
    const first = page.locator("section[aria-label='Module entitlement cards'] article").nth(1);
    await shot("features", [[8, first.getByRole("button", { name: /^Starter/ }), "corner"]], { from: first });
  } else {
    const table = page.locator("section[aria-label='Module entitlement matrix']");
    const rows = table.locator("tbody tr");
    await shot("features", [[8, rows.nth(1).getByRole("button").nth(1), "corner"]], { from: table, to: rows.nth(3), across: table, below: 0 });
  }
};

const manual = { height: 1200, as: "super", take };
export default manual;
