import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./maintenance-quotes.json";

const pic = pictures("maintenance-quotes", sizes);

/** Quotations for cleaning and maintenance. */
export const maintenanceQuotesManual: Manual = {
  id: "maintenance-quotes",
  label: "Maintenance quotations",
  title: "Make a quotation for cleaning or maintenance",
  intro: "The form starts with a ready-made letter, prices and terms, so you only change what is different for this client. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("start"),
      alt: "Buttons above the quotation list, numbered 1: the New Quotation button.",
      items: [{ heading: "Start a quotation", body: <>Open <B>Quotations</B> from the menu, then select this.</> }],
    },
    {
      ...pic("client"),
      alt: "Top of the quotation form, numbered 2 to 5: valid until date, status, link to an existing customer, and client name and address.",
      items: [
        { heading: "How long the price stands", body: "Set to 15 days from today. If you change it, also change the first line of the terms below." },
        { heading: "Status", body: "Start with Draft. Come back later to mark it Sent, Approved or Declined." },
        { heading: "Choose the customer", body: "This fills in the name and address for you. Leave it empty for someone who is not in your list yet." },
        { heading: "Or type the client", body: "The name is required. Both print at the top of the quotation." },
      ],
    },
    {
      ...pic("rates"),
      alt: "Prices in the quotation form, numbered 6 to 9: quantity and price of an item, Add Item, the total and the service rate list.",
      items: [
        { heading: "Check every line", body: "The descriptions and prices are only samples. Put your own, and use the trash button to remove a line." },
        { heading: "Add more lines", body: "Use one line for each type of aircon or service." },
        { heading: "Total", body: "Adds up by itself from quantity times price." },
        { heading: "Service rates", body: "Other prices for the client's information, such as a check-up. These are not part of the total. Remove them if you do not need them." },
      ],
    },
    {
      ...pic("finish"),
      alt: "Bottom of the quotation form, numbered 10 to 12: inclusions and terms, signatory name, and the Save and Preview Quotation button.",
      items: [
        { heading: "Inclusions and terms", body: "Write one per line. Each line prints as its own item." },
        { heading: "Who signs", body: "The name and job title at the bottom of the page." },
        { heading: "Save", body: "The system gives it a number and opens the page you can print." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Nothing is sent to the client.</B> Print it or save it as a PDF, then send it yourself.</>,
            <><B>To change it later,</B> select Edit on its row in the list.</>,
            <><B>Only a business admin can delete</B> a quotation. If the client says no, mark it Declined instead.</>,
          ]}
        />
      ),
    },
  ],
};
