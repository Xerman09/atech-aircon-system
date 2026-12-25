/** Changing a shop's plan and reminding shops of bills coming due. */
const take = async ({ page, open, shot, field, pick, button, panel, size, phone, root }) => {
  await size(phone ? 390 : 700, 1800);
  await open(`${root}/subscriptions`, page.locator("article", { hasText: "FrostFix" }));
  const tabs = page.locator("nav[aria-label='Billing status tabs']");
  const perPlan = page.locator("section[aria-label='Businesses per plan']");
  await shot("find", [[1, tabs.locator("a").filter({ hasText: "Past Due" }), true], [2, perPlan.getByText("Pro Plan", { exact: true })]], { from: tabs, to: perPlan });
  const shop = page.locator("article", { hasText: "FrostFix" });
  const plan = shop.getByRole("button", { name: /^Plan/ });
  await shot("shop", [[3, plan, true]], { from: shop });
  await plan.click();
  await shot("change", [[4, pick("Subscription Plan").last()], [5, pick("Billing Status").last()], [6, field("sub-expires")], [7, button("Save subscription"), true]], { from: panel, across: panel, pad: 0 });
  await open(`${root}/revenue`, page.getByRole("tab", { name: /^Due Soon/ }));
  const tab = page.getByRole("tab", { name: /^Due Soon/ });
  await tab.click();
  const due = page.locator("section[aria-label='Subscription bills coming due']");
  const send = due.locator("ul").getByRole("button", { name: /^Send/ }).first();
  await send.waitFor();
  await shot("remind", [[8, tab, true], [9, pick("Due within")], [10, button(/^Remind all/), true], [11, send, true]], { from: tab, to: send, across: due });
};

const manual = { height: 1200, as: "super", take };
export default manual;
