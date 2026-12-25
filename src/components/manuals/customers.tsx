import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./customers.json";

const pic = pictures("customers", sizes);

/** Adding, finding and editing customers. */
export const customersManual: Manual = {
  id: "customers",
  label: "Customer records",
  title: "Add, find and edit customers",
  intro: "Keep one record for each customer. Their aircon units, services, quotations and invoices all connect to it.",
  sections: [
    {
      ...pic("list"),
      alt: "Top of the customer list, numbered 1 and 2: the search box and the Add Customer button.",
      items: [
        { heading: "Search first", body: <>Open <B>Customers &amp; AC units</B>. Search the name, phone, city or customer code to make sure they are not in the list yet.</> },
        { heading: "Add a customer", body: "A form opens over the list." },
      ],
    },
    {
      ...pic("who"),
      alt: "The Register New Customer form, numbered 3 to 6: Person or Company, name, phone and email, and the address boxes.",
      items: [
        { heading: "Person or company", body: "Choose Company for offices and shops. You can then add a contact person." },
        { heading: "Name", body: "This is the only box you must fill in. The name appears on quotations, invoices and reports." },
        { heading: "Phone and email", body: "Your team can tap these on the customer's card to call or write." },
        { heading: "Address", body: "Type the street, then choose the province, city and barangay in that order." },
      ],
    },
    {
      ...pic("save"),
      alt: "Bottom of the form, numbered 7 to 9: payment terms, notes and the Create customer button.",
      items: [
        { heading: "Payment terms", body: "When this customer usually pays, such as Upon Completion or Net 30 Days." },
        { heading: "Notes for the technician", body: "Gate color, landmark, parking or guard rules. Do not write door codes or passwords." },
        { heading: "Save", body: "The customer gets a code, such as CUST-0007, and shows at the top of the list." },
      ],
    },
    {
      ...pic("card"),
      alt: "A customer card, numbered 10 to 12: the customer code, Manage AC Units and Edit / Update Pin.",
      items: [
        { heading: "Customer code", body: "The system gives this. Use it to tell apart customers with the same name." },
        { heading: "Open their units and jobs", body: "See the customer's aircon units, services done and quotations in one place." },
        { heading: "Edit the record", body: <>Change any detail here. The button says <B>Edit &amp; Geotag</B> if the customer has no map pin yet.</> },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>From a web inquiry?</B> Use Convert to Customer there, so you do not type everything again.</>,
            <><B>Records cannot be deleted</B> from this page. If you made a double, keep using the older one.</>,
            <><B>Keep only what you need.</B> The Data Privacy Act covers these details, so do not share them outside your shop.</>,
          ]}
        />
      ),
    },
  ],
};
