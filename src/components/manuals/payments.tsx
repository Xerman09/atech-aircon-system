import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./payments.json";

const pic = pictures("payments", sizes);

/** Recording money received from customers. */
export const paymentsManual: Manual = {
  id: "payments",
  label: "Payments",
  title: "Post a customer's payment",
  intro: "Record every peso you receive, full or partial. The balance and status of the bill change by themselves. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("start"),
      alt: "The Post AR Payment button above the payment list, numbered 1.",
      items: [{ heading: "Start a payment", body: <>Open <B>Payments</B> from the menu, then select this. AR means accounts receivable, the money customers owe you.</> }],
    },
    {
      ...pic("amount"),
      alt: "Top of the payment form, numbered 2 to 6: the bill, payment method and date, Pay Full, OR or AR number, and reference number.",
      items: [
        { heading: "Choose the bill", body: "Check this first, because one is already chosen for you. Only issued bills with a balance are in the list." },
        { heading: "Method and date", body: "Cash, GCash, bank transfer and so on, and the day you received the money." },
        { heading: "Amount", body: "It starts at the full balance. Type less for a partial payment. Pay Full puts the full balance back." },
        { heading: "OR / AR number", body: "The number on the paper receipt you gave the customer." },
        { heading: "Reference number", body: "Copy it from the GCash or bank message, so you can check it later." },
      ],
    },
    {
      ...pic("post"),
      alt: "Bottom of the payment form, numbered 7 to 9: notes, the balance after posting and the Post Payment button.",
      items: [
        { heading: "Notes", body: "Such as downpayment, or who collected the money." },
        { heading: "Check what is left", body: "This is what the customer will still owe after this payment." },
        { heading: "Post the payment", body: "Check everything once more. A posted payment cannot be edited or removed in the system." },
      ],
    },
    {
      ...pic("row"),
      alt: "The buttons of an invoice in the list, numbered 10: Post Payment.",
      items: [{ heading: "Or start from the bill", body: "In Invoices, this opens the same form with the bill already chosen." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Idempotency Key</B> is filled in for you. Leave it as it is. It stops the same payment from being saved twice if your internet is slow.</>,
            <><B>You cannot post more than the balance.</B> If a customer pays for two bills, post one payment on each.</>,
            <><B>The system does not receive money.</B> It only records what the customer already paid you.</>,
          ]}
        />
      ),
    },
  ],
};
