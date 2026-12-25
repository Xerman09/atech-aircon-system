import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./unpaid-balances.json";

const pic = pictures("unpaid-balances", sizes);

/** Who still owes the shop, and for how long. */
export const unpaidBalancesManual: Manual = {
  id: "unpaid-balances",
  label: "Unpaid balances",
  title: "See who still owes you and for how long",
  intro: "This report groups unpaid bills by how late they are, so you know who to call first. You need the Pro plan or higher.",
  sections: [
    {
      ...pic("cards"),
      alt: "Cards at the top of the report, numbered 1 to 3: total unpaid, current, and three groups of late bills.",
      items: [
        { heading: "All unpaid bills", body: <>Open <B>Unpaid balances</B> from the menu. This card is everything customers owe you.</> },
        { heading: "Current", body: "Not late yet. The due date has not passed." },
        { heading: "Late bills", body: "1 to 30, 31 to 60, and more than 60 days past the due date. Select a card to see only those bills." },
      ],
    },
    {
      ...pic("filters"),
      alt: "Filters of the report, numbered 4 to 6: as of date, overdue bracket and search.",
      items: [
        { heading: "As of date", body: "Today, unless you choose another day. Pick a past date to see what was unpaid then." },
        { heading: "Overdue bracket", body: "Works the same as the cards above." },
        { heading: "Search", body: "Type a customer or invoice number." },
      ],
    },
    {
      ...pic("list"),
      alt: "The list of unpaid bills, numbered 7: how late each bill is and what is still unpaid.",
      items: [{ heading: "Read each bill", body: "See how many days late it is, and what is left after payments. On a phone, slide the table sideways to see every column." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>To record a payment,</B> open Payments. The bill leaves this list once it is fully paid.</>,
            <><B>A bill with no due date</B> is counted from its issue date.</>,
            <><B>Drafts and void bills</B> are not in this report.</>,
          ]}
        />
      ),
    },
  ],
};
