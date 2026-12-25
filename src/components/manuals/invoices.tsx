import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./invoices.json";

const pic = pictures("invoices", sizes);

/** Billing a customer with a job order or an invoice. */
export const invoicesManual: Manual = {
  id: "invoices",
  label: "Job orders and invoices",
  title: "Bill a customer with a job order or invoice",
  intro: "Put aircon sales, servicing and parts on one bill. The system adds it up and keeps track of what the customer still owes. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("start"),
      alt: "The Create Job Order / Invoice button above the invoice list, numbered 1.",
      items: [{ heading: "Start a bill", body: <>Open <B>Invoices</B> from the menu, then select this. Add the customer first if they are not in your list.</> }],
    },
    {
      ...pic("bill"),
      alt: "Top of the bill form, numbered 2 to 6: customer, document type, initial status, issue and due dates, and tax.",
      items: [
        { heading: "Customer", body: "Check this first. The form starts with the first customer in your list, not the last one you opened." },
        { heading: "Document type", body: "Choose the kind of paper you give the customer. The numbering and payments work the same way." },
        { heading: "Issued or Draft", body: "Issued counts right away as money the customer owes. Choose Draft if you are still checking the bill." },
        { heading: "Dates", body: "Leave the due date blank if they must pay at once. It is used to tell you when a bill is late." },
        { heading: "Tax", body: "Type the amount, not a percent. Leave 0 if you do not add tax." },
      ],
    },
    {
      ...pic("lines"),
      alt: "Lines of the bill, numbered 7 to 9: buttons to add a line, description, quantity and price, and discount.",
      items: [
        { heading: "Add a line", body: "Use the button that fits. Your sales report uses this to split unit sales from servicing." },
        { heading: "Describe and price it", body: "The price is for one unit. The system multiplies it by the quantity." },
        { heading: "Discount", body: "An amount taken off that line only." },
      ],
    },
    {
      ...pic("save"),
      alt: "Bottom of the bill form, numbered 10 to 12: notes, the balance due and the save button.",
      items: [
        { heading: "Notes", body: "These print on the bill under Remarks." },
        { heading: "Check the total", body: "This is what the customer will owe." },
        { heading: "Save", body: "The bill gets its number and shows at the top of the list." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>A saved bill cannot be edited.</B> If something is wrong, a business admin voids it and you make a new one.</>,
            <><B>To issue a draft,</B> select View on its row, then Issue Document.</>,
            <><B>Already have a quotation?</B> Use To Invoice in Quotations, so you do not type the prices again.</>,
          ]}
        />
      ),
    },
  ],
};
