/** Logo and brand colors in Storefront settings, and the booking page with them. */
const take = async ({ page, open, shot, field, button, phone, site, admin }) => {
  await open(`${admin}/settings`, page.locator("#primary-color"));
  const heading = page.getByRole("heading", { name: "Branding & Logo" });
  await shot("brand", [[1, page.getByText("Upload logo", { exact: true }), true], [2, field("primary-color")], [3, field("accent-color")]], { from: heading, to: page.locator("#accent-color"), below: phone ? 14 : 32 });
  const preview = page.locator("[aria-label='Live storefront hero preview']");
  await shot("preview", [[4, preview.getByText("Aircon Sales & Servicing")]], { from: preview });
  const save = button("Save storefront settings");
  await shot("save", [[5, save, true]], { from: save, pad: 24 });
  await open(site, page.locator("#top"));
  await shot("result", [[6, page.locator("#top").getByRole("link", { name: /Book a Service/ }).first(), true]], { from: null, to: page.locator("#top h1") , below: 260 });
};

const manual = { height: 900, take };
export default manual;
