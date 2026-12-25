import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./aircon-units.json";

const pic = pictures("aircon-units", sizes);

/** The aircon units of a customer. */
export const airconUnitsManual: Manual = {
  id: "aircon-units",
  label: "Aircon units",
  title: "Record a customer's aircon units",
  intro: "Add each aircon as its own unit. You need one before you can log a service or set a maintenance date.",
  sections: [
    {
      ...pic("open"),
      alt: "A customer card, numbered 1: the Manage AC Units button.",
      items: [{ heading: "Open the customer's units", body: <>In <B>Customers &amp; AC units</B>, find the customer and select this. The number shows how many units they have.</> }],
    },
    {
      ...pic("list"),
      alt: "The units of a customer, numbered 2 and 3: the Add AC Unit button and the Edit button of a unit.",
      items: [
        { heading: "Add a unit", body: "Do this once for each aircon, even if two are the same model." },
        { heading: "Edit a unit", body: "Fix a detail, or change the status when a unit is under repair or no longer used." },
      ],
    },
    {
      ...pic("add"),
      alt: "The Register New AC Unit form, numbered 4 to 9: brand and model, type and horsepower, room, serial number and install date, the Inverter box and the Register Unit button.",
      items: [
        { heading: "Brand and model", body: "Only the brand is required. The model is on the label at the side or bottom of the indoor unit." },
        { heading: "Type and horsepower", body: "Such as Split Type, 1.5. This helps you quote the right cleaning price." },
        { heading: "Room", body: "Type where it is, such as Master bedroom, so the technician goes to the right unit." },
        { heading: "Serial number and install date", body: "Useful for warranty claims. Leave them blank if you do not know." },
        { heading: "Inverter", body: "Clear the box if the unit is not an inverter type." },
        { heading: "Save the unit", body: "It appears in the list right away." },
      ],
    },
    {
      ...pic("more"),
      alt: "Bottom of the pop-up, numbered 10: the link to the full AC registry and service history.",
      items: [{ heading: "Open the full page", body: "It has everything about this customer's units, plus warranty dates and technician notes." }],
    },
    {
      ...pic("page"),
      alt: "A unit on the full page, numbered 11 and 12: the Edit Unit button and the red trash button.",
      items: [
        { heading: "Edit from here too", body: "Add the warranty end date and any notes, such as where the outdoor unit is mounted." },
        { heading: "Remove a unit", body: "Only a business admin can do this, and it happens right away. If the unit was only replaced, change its status instead so you keep its history." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Search on the full page</B> by brand, model, serial number or room when a customer has many units.</>,
            <><B>Next PMS</B> on a unit comes from its last service record. You do not type it here.</>,
          ]}
        />
      ),
    },
  ],
};
