/** The super admin Overview and System Health pages. */
const take = async ({ page, open, shot, field, pick, size, phone, root }) => {
  await size(phone ? 390 : 700, 1800);
  await open(root, page.getByText("Total Businesses", { exact: true }));
  const metrics = page.locator("section[aria-label='Platform metrics']");
  const card = (name) => metrics.getByText(name, { exact: true });
  await shot("numbers", [[1, card("Total Businesses")], [2, card("Pending Approval")], [3, card("Active Storefronts")], [4, card("Shop Users")]], { from: metrics });
  await shot("find", [[5, field("business-search")], [6, pick("Account Status")], [6, pick("Subscription Plan")], [6, pick("Billing Status")]], { from: page.locator("section[aria-label='Filter businesses']") });
  await open(`${root}/settings`, page.getByText("Overall Status", { exact: true }));
  const status = page.locator("section[aria-label='Platform status']");
  const line = (name) => status.getByText(name, { exact: true });
  await shot("health", [[7, line("Overall Status")], [8, line("Business Records")], [8, line("File Uploads")], [9, line("Platform Time")]], { from: status });
  const totals = page.locator("section[aria-label='Activity totals']");
  await shot("totals", [[10, totals.getByText("Activity Totals")]], { from: totals });
};

const manual = { height: 1200, as: "super", take };
export default manual;
