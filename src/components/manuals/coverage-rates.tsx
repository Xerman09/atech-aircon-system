import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./coverage-rates.json";

const pic = pictures("coverage-rates", sizes);

/** Where the shop works, what it charges and the units it sells. */
export const coverageRatesManual: Manual = {
  id: "coverage-rates",
  label: "Coverage areas, rates and aircon catalog",
  title: "Set your coverage areas, rates and aircon catalog",
  intro: "Tell customers where you work, what your services cost and which aircon units you sell. You need to be a business admin.",
  sections: [
    {
      ...pic("coverage"),
      alt: "Service Coverage Areas, numbered 1 to 3: the Add city button, the city box and the barangays box.",
      items: [
        { heading: "Add a city", body: <>Open <B>Storefront settings</B> from the menu, stay on <B>General &amp; Catalog</B>, and scroll to Service Coverage Areas. Add one row for each city you serve, up to 30.</> },
        { heading: "City", body: "Type the full name, such as City of Marikina, so customers can find you in the provider directory." },
        { heading: "Barangays", body: "Separate them with commas. You can list up to 50 for each city." },
      ],
    },
    {
      ...pic("rates"),
      alt: "Service Rates, numbered 4 to 7: the Add service rate button, service name, price and unit, and short description.",
      items: [
        { heading: "Add a service", body: "Add one row for each service with its own price, up to 50." },
        { heading: "Service name", body: "Use words customers know, such as Split-type cleaning." },
        { heading: "Price and unit", body: "Type the number only. The unit says what the price is for, such as per unit or per visit." },
        { heading: "Short description", body: "One line on what is included. You can leave it blank." },
      ],
    },
    {
      ...pic("catalog"),
      alt: "AC Unit Catalog, numbered 8 to 11: the Add AC unit button, brand, model, type and horsepower, price and description, and the Inverter checkbox.",
      items: [
        { heading: "Add a unit you sell", body: "Skip this part if you only do servicing. You can list up to 100 units." },
        { heading: "Brand, model, type and horsepower", body: "Copy these from the box or the unit's label." },
        { heading: "Price and description", body: "Say in the description whether installation is included." },
        { heading: "Inverter", body: "Leave it checked only if the unit is an inverter type." },
      ],
    },
    {
      ...pic("save"),
      alt: "Bottom of Storefront settings, numbered 12: the Save storefront settings button.",
      items: [{ heading: "Save", body: "Nothing changes on your booking page until you select this." }],
    },
    {
      ...pic("result"),
      alt: "Service rates on the booking page, numbered 13: the name, price and Book button of the first service.",
      items: [{ heading: "What customers see", body: <>Each service becomes a card with its price. Select <B>View Storefront</B> to check your page.</> }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>To remove a row,</B> select its red trash button, then save.</>,
            <><B>Old bills do not change.</B> New rates do not affect quotations and invoices you already made.</>,
            <><B>The catalog is a price list,</B> not a stock count. Selling a unit does not lower any quantity.</>,
          ]}
        />
      ),
    },
  ],
};
