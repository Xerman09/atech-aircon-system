import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./quote-to-invoice.json";

const pic = pictures("quote-to-invoice", sizes);

/** From a finished quotation to a draft invoice. */
export const quoteToInvoiceManual: Manual = {
  id: "quote-to-invoice",
  label: "Print a quotation or turn it into an invoice",
  title: "Print a quotation, then turn it into an invoice",
  intro: "Give the client a clean copy. When they say yes, make the invoice without typing the prices again. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("open"),
      alt: "The buttons of a quotation in the list, numbered 1: Preview / Print.",
      items: [{ heading: "Open the preview", body: <>Go to <B>Quotations</B> and find the row. On a phone, slide the table sideways to see the buttons.</> }],
    },
    {
      ...pic("print"),
      alt: "Preview of a quotation, numbered 2: the Print / Save as PDF button.",
      items: [{ heading: "Print or save", body: <>Choose your printer, or choose <B>Save as PDF</B> to send it by email or chat.</> }],
    },
    {
      ...pic("status"),
      alt: "The Status list in the quotation form, numbered 3.",
      items: [{ heading: "Record the answer", body: <>Select <B>Edit</B> on the row and set the status to Approved or Declined. This is for your own tracking.</> }],
    },
    {
      ...pic("convert"),
      alt: "The buttons of a quotation in the list, numbered 4: To Invoice.",
      items: [{ heading: "Turn it into an invoice", body: "This makes a draft invoice dated today with the same total. The client does not owe anything yet." }],
    },
    {
      ...pic("done"),
      alt: "A converted quotation in the list, numbered 5: the invoice number under the Converted to Invoice status.",
      items: [{ heading: "Issue the invoice", body: <>Select the invoice number to go to <B>Invoices</B>. Select View on the draft, check it, then select <B>Issue Document</B>.</> }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>If the client was not in your list,</B> turning the quotation into an invoice also adds them as a company customer.</>,
            <><B>Editing the quotation later</B> does not change the invoice. They are separate papers.</>,
            <><B>The button can be used once.</B> After that, the row shows the invoice number instead.</>,
          ]}
        />
      ),
    },
  ],
};
