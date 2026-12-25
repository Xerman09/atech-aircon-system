/** Searching and reading the activity log. */
const take = async ({ page, open, shot, field, pick, size, phone, root }) => {
  await size(phone ? 390 : 700, 1800);
  await open(`${root}/audit-logs`, page.locator("article").first());
  await shot("find", [[1, field("audit-search")], [2, pick("Activity")]], { from: page.locator("section[aria-label='Filter activity']") });
  // Every picture session adds sign-ins, so ask for the entry instead of looking for it on the first page.
  await open(`${root}/audit-logs?action=business.status.updated`, page.getByText("Business status changed").last());
  const row = page.locator("article", { hasText: "Business status changed" }).first();
  await shot("read", [[3, row.getByText("Business status changed")], [4, row.locator("p").first()], [5, row.locator("p").last()]], { from: row });
};

const manual = { height: 1200, as: "super", take };
export default manual;
