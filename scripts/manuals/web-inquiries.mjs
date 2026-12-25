/** The inquiry queue: finding a request, answering it and turning it into a customer. */
const take = async ({ page, open, shot, field, pick, button, admin }) => {
  await open(`${admin}/inquiries`, page.getByText("Carla Mendoza"));
  const card = (name) => page.locator("article", { hasText: name });
  await shot("find", [[1, field("inq-search")], [2, pick("Lead Status")], [2, pick("Service Type")]], { from: field("inq-search"), to: pick("Service Type").locator("xpath=.."), pad: 20 });
  const carla = card("Carla Mendoza");
  await shot("answer", [[3, carla.locator("a[href^='tel:']"), true], [4, carla.getByText("Dec 26, 2026").or(carla.getByText(/^[A-Z][a-z]{2} \d+, \d{4}$/)).first()], [5, button("Mark Contacted"), true], [6, carla.getByRole("button", { name: /^Close/ }), true], [7, carla.getByRole("button", { name: /Convert to Customer/ }), true]], { from: carla });
  const hana = card("Hana Reyes");
  await shot("done", [[8, hana.getByRole("link", { name: /View in Customer CRM/ }), true]], { from: hana });
};

const manual = { height: 900, take };
export default manual;
