/** The AI and Code panels of Page Builder. The AI key is blank here, so the app's built-in generator answers. */
const take = async ({ page, open, shot, field, button, admin }) => {
  await open(`${admin}/settings`, page.getByRole("tab", { name: /Page Builder/ }));
  await page.getByRole("tab", { name: /Page Builder/ }).click();
  const panels = page.getByRole("tablist", { name: "Builder sidebar panels" });
  const tab = (name) => page.getByRole("tab", { name, exact: true });
  await tab("AI").click();
  await button("Summer Promo").click();
  const generate = button("Generate Storefront with AI");
  await shot("ask", [[1, tab("AI"), true], [2, page.getByText("Quick Prompt Ideas")], [3, page.getByText("Style Preset")], [4, field("ai-storefront-prompt")], [5, page.getByText("Also update brand colors"), true], [6, generate, true]], { from: panels, to: generate });
  await generate.click();
  const done = page.getByRole("status").filter({ hasText: /./ }).last();
  await done.waitFor();
  await page.waitForTimeout(500);
  await shot("result", [[7, done.getByText(/^#[0-9A-F]{6}$/).last()]], { from: generate, to: done, below: 20 });
  const publish = button("Publish Layout");
  await shot("publish", [[8, button("Clean Preview"), true], [9, publish, true]], { from: page.getByRole("heading", { name: "Visual Website Canvas" }), to: publish, below: 24 });
  await tab("Code").click();
  await shot("code", [[10, tab("Code"), true], [11, field("storefront-global-css")]], { from: panels, to: page.locator("#storefront-global-css") });
};

const manual = { height: 900, take };
export default manual;
