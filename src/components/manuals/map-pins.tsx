import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./map-pins.json";

const pic = pictures("map-pins", sizes);

/** Map pins of customers and directions for technicians. */
export const mapPinsManual: Manual = {
  id: "map-pins",
  label: "Map pins and directions",
  title: "Pin a customer on the map and get directions",
  intro: "A map pin takes your technician to the right gate, even when the street address is hard to find.",
  sections: [
    {
      ...pic("start"),
      alt: "A customer card without a pin, numbered 1 and 2: the No map pin label and the Edit and Geotag button.",
      items: [
        { heading: "See who has no pin", body: <>Open <B>Customers &amp; AC units</B>. Customers without one show this label.</> },
        { heading: "Open the record", body: "Scroll down the form to the map. You can also set the pin while you add a new customer." },
      ],
    },
    {
      ...pic("pin"),
      alt: "The map in the customer form, numbered 3 to 6: Get Current Location, the pin, the latitude and longitude boxes, and Clear Pin.",
      items: [
        { heading: "Use your location", body: "Use this only while you are at the customer's place. Allow location access when your browser asks." },
        { heading: "Or place the pin yourself", body: "Move and zoom the map, then select the exact spot. Select another spot to move the pin." },
        { heading: "Or type the numbers", body: "Use this if the customer sent you a latitude and longitude." },
        { heading: "Start over", body: "This takes the pin off the map." },
      ],
    },
    {
      ...pic("save"),
      alt: "Bottom of the customer form, numbered 7: the Save button.",
      items: [{ heading: "Save the record", body: "The pin is not kept until you save the form." }],
    },
    {
      ...pic("go"),
      alt: "A customer card with a pin, numbered 8: the Navigate button.",
      items: [{ heading: "Get directions", body: "Opens Google Maps in a new tab with the route to the pin. On a phone it may open the Google Maps app." }],
    },
    {
      ...pic("missing"),
      alt: "The Geotag Status list above the customers, numbered 9.",
      items: [{ heading: "Find the ones left", body: <>Choose <B>Missing coordinates</B> to list every customer who still needs a pin.</> }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>The dashboard map</B> shows every customer who has a pin.</>,
            <><B>If your location is far off,</B> turn on GPS on your phone and try outside, or place the pin by hand.</>,
            <><B>The pin and the address are separate.</B> If a customer moves, update both.</>,
          ]}
        />
      ),
    },
  ],
};
