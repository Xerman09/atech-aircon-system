/** A customer sending a booking request on a shop's page. */
const take = async ({ page, open, shot, field, pick, button, size, phone, site }) => {
  await size(phone ? 390 : 700, 1400);
  const send = button("Submit inquiry");
  await open(site, send);
  await shot("page", [[1, page.locator("#services h2").first()], [2, page.locator("section#services article, section#services li").first(), "corner"]], { from: page.locator("section#services") });
  await page.locator("input[id$='-name']").fill("Carla Mendoza");
  await page.locator("input[id$='-phone']").fill("0917 000 0021");
  await shot("you", [[3, field("-name")], [3, field("-phone")], [3, field("-email")], [4, pick("Service Needed")], [5, field("-date")]], { from: page.locator("form").filter({ has: send }), to: page.locator("input[id$='-date']"), across: page.locator("form").filter({ has: send }), pad: 0, below: 24 });
  await shot("send", [[6, button(/current location/i), true], [6, pick("City")], [6, pick("Barangay")], [6, field("-address")], [7, field("-message")], [8, page.locator("label[for$='-consent'] span").first(), true], [9, send, true]], { from: button(/current location/i), to: send, across: page.locator("form").filter({ has: send }), below: 24 });
};

const manual = { height: 1200, as: "guest", take };
export default manual;
