import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./net-income.json";

const pic = pictures("net-income", sizes);

/** Sales, expenses and what is left. */
export const netIncomeManual: Manual = {
  id: "net-income",
  label: "Sales and net income",
  title: "See your sales, expenses and net income",
  intro: "Check if your shop is earning for any period you choose. You need the Pro plan or higher.",
  sections: [
    {
      ...pic("period"),
      alt: "Top of the report, numbered 1 to 3: From and To dates, Accrual Basis and Cash Basis.",
      items: [
        { heading: "Choose the dates", body: <>Open <B>Sales &amp; net income</B> from the menu. It starts with this month.</> },
        { heading: "Accrual Basis", body: "Counts every bill you issued in those dates, even if the customer has not paid yet." },
        { heading: "Cash Basis", body: "Counts only the payments you received in those dates." },
      ],
    },
    {
      ...pic("totals"),
      alt: "Four totals, numbered 4 to 7: gross sales, total expenses, net income and the comparison.",
      items: [
        { heading: "Gross sales", body: "Your sales before any expense is taken off." },
        { heading: "Total expenses", body: "Everything recorded in Expenses for those dates." },
        { heading: "Net income", body: "Sales minus expenses. If it is below zero, the shop spent more than it sold." },
        { heading: "Comparison", body: "The same sales counted the other way. A big gap means customers still owe you." },
      ],
    },
    {
      ...pic("split"),
      alt: "Two breakdowns, numbered 8 and 9: the sales report and the expense report.",
      items: [
        { heading: "Where sales came from", body: "Unit sales, servicing, parts and other charges. This follows the category of each line on your bills." },
        { heading: "Where money went", body: "Parts, fuel and field work, and overhead. This follows the category of each expense." },
      ],
    },
    {
      ...pic("statement"),
      alt: "The Profit and Loss Statement table, numbered 10.",
      items: [{ heading: "Read the summary", body: "The same numbers from top to bottom, ending with your net income. Useful to show your bookkeeper." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>The report is only as complete as your records.</B> Post payments and expenses before you read it.</>,
            <><B>Drafts and void bills</B> are not counted.</>,
            <><B>Do not file taxes from this page alone.</B> Ask your accountant to check it.</>,
          ]}
        />
      ),
    },
  ],
};
