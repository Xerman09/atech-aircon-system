import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./print-void-invoice.json";

const pic = pictures("print-void-invoice", sizes);

/** Printing, issuing and voiding a bill. */
export const printVoidInvoiceManual: Manual = {
  id: "print-void-invoice",
  label: "Print or void an invoice",
  title: "Print, issue or void an invoice",
  intro: "Open a bill to print it for the customer, issue a draft, or cancel a bill that was made by mistake. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("open"),
      alt: "The buttons of an invoice in the list, numbered 1: View.",
      items: [{ heading: "Open the bill", body: <>Go to <B>Invoices</B> and find the row. On a phone, slide the table sideways to see the button.</> }],
    },
    {
      ...pic("view"),
      alt: "Details of an invoice, numbered 2: the Print Service Charge Invoice button.",
      items: [{ heading: "Open the page to print", body: "Check the lines, total and balance here first." }],
    },
    {
      ...pic("print"),
      alt: "The page to print, numbered 3: the Print / Save as PDF button.",
      items: [{ heading: "Print or save", body: <>Choose your printer, or choose <B>Save as PDF</B> to send it by email or chat. The signature lines are at the bottom.</> }],
    },
    {
      ...pic("draft"),
      alt: "Bottom of a draft invoice, numbered 4: the Issue Document button.",
      items: [{ heading: "Issue a draft", body: "Only drafts have this button. After you select it, the total counts as money the customer owes and you can post payments." }],
    },
    {
      ...pic("void"),
      alt: "Bottom of an issued invoice, numbered 5: the Void Document button.",
      items: [{ heading: "Void a wrong bill", body: "The bill stays in your list as Void and its balance becomes zero. It happens as soon as you select the button and cannot be undone." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Only a business admin can void,</B> and only if no payment is posted on the bill. Otherwise the button does not show.</>,
            <><B>This is not a BIR official receipt.</B> Ask your accountant which receipts your shop must give.</>,
            <><B>A blank due date</B> prints as the issue date.</>,
          ]}
        />
      ),
    },
  ],
};
