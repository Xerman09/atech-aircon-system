import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./billing-revenue.json";

const pic = pictures("billing-revenue", sizes);

/** Billing shops for their plan and tracking what was collected. */
export const billingRevenueManual: Manual = {
  id: "billing-revenue",
  label: "Subscription bills, payments and revenue",
  title: "Bill a shop and record its payment",
  intro: "Issue a bill for a shop's plan, record the money when it arrives, and see how much was collected.",
  sections: [
    {
      ...pic("start"),
      alt: "The Issue Subscription Bill button, numbered 1.",
      items: [{ heading: "Start a bill", body: <>Open <B>Revenue &amp; Unpaid</B> from the menu, then select this.</> }],
    },
    {
      ...pic("bill"),
      alt: "The bill form, numbered 2 to 7: business, plan, period, issue and due dates, fee amount and the Issue Invoice button.",
      items: [
        { heading: "Business", body: "Choose the shop to bill. Its plan and usual fee fill in." },
        { heading: "Plan", body: "Changing this changes the fee too." },
        { heading: "Period", body: "The dates this bill covers." },
        { heading: "Issue and due dates", body: "The due date is 7 days from today unless you change it." },
        { heading: "Fee", body: "Always check this. If the plan has no price set in Plans & Modules, a built-in amount is filled in, which may be wrong." },
        { heading: "Issue", body: "The bill is saved and appears in Subscription Bills. Send it to the shop yourself." },
      ],
    },
    {
      ...pic("open"),
      alt: "The Subscription Bills tab, numbered 8 and 9: the tab and the Record Payment button of a bill.",
      items: [
        { heading: "Find the bill", body: "Open this tab. You can also search by shop name or bill number above." },
        { heading: "Record a payment", body: "Do this only after the money arrives." },
      ],
    },
    {
      ...pic("pay"),
      alt: "The payment form, numbered 10 to 12: date and amount, method and reference numbers, and the Post Payment button.",
      items: [
        { heading: "Date and amount", body: "The full balance is filled in. Type a smaller amount if the shop paid only part." },
        { heading: "How they paid", body: "Choose the method, then add the reference and receipt numbers if you have them." },
        { heading: "Post it", body: "When a bill is fully paid, the shop's billing status becomes active." },
      ],
    },
    {
      ...pic("totals"),
      alt: "Four totals, numbered 13 to 15: collected, unpaid and overdue balances, and expected monthly fees.",
      items: [
        { heading: "Collected", body: "Payments received. Set dates at the top to check one period." },
        { heading: "Unpaid and overdue", body: "What shops still owe, and how much of it is already late." },
        { heading: "Expected monthly fees", body: "What active shops should pay each month in total." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Other tabs:</B> Unpaid Clients ranks who owes the most, Payments Received lists every payment, and Monthly Profit adds them up by month.</>,
            <><B>You cannot edit a payment after you post it.</B> Check the amount first.</>,
          ]}
        />
      ),
    },
  ],
};
