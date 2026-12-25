import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./expenses.json";

const pic = pictures("expenses", sizes);

/** Recording what the shop spends. */
export const expensesManual: Manual = {
  id: "expenses",
  label: "Expenses",
  title: "Record what your shop spends",
  intro: "Log parts, fuel, rent and other costs as they happen, so your net income report is right. You need the Pro plan or higher.",
  sections: [
    {
      ...pic("start"),
      alt: "The button that records an expense, numbered 1.",
      items: [{ heading: "Start an expense", body: <>Open <B>Expenses</B> from the menu, then select this.</> }],
    },
    {
      ...pic("what"),
      alt: "Top of the expense form, numbered 2 to 6: date, category, GL account, description, and supplier and subcategory.",
      items: [
        { heading: "Date", body: "The day you spent the money, not the day you type it." },
        { heading: "Category", body: "Parts and freon, fuel and field operations, or overhead such as rent and power. Your reports group costs this way." },
        { heading: "Account", body: "Optional. Choose one if your bookkeeper uses the chart of accounts." },
        { heading: "Description", body: "Say what you bought and how many." },
        { heading: "Supplier and subcategory", body: "Optional. They make the expense easier to find later." },
      ],
    },
    {
      ...pic("paid"),
      alt: "Bottom of the expense form, numbered 7 to 11: amount, payment method and account used, receipt number, receipt photo and the Save Expense button.",
      items: [
        { heading: "Amount", body: "The total on the receipt." },
        { heading: "How you paid", body: "Choose the method, then the bank or e-wallet account the money came from, if any." },
        { heading: "Receipt number", body: "Copy the number from the supplier's receipt or sales invoice." },
        { heading: "Photo of the receipt", body: "One picture in JPEG, PNG or WebP, up to 5 MB. Make sure the date and total can be read." },
        { heading: "Save", body: "The expense goes in the list and in your reports right away." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>To fix a mistake,</B> select Edit on its row. Only a business admin can delete an expense.</>,
            <><B>Account not in the list?</B> A business admin can add it in Bank accounts.</>,
            <><B>Keep the paper receipts.</B> The photo is for your own records.</>,
          ]}
        />
      ),
    },
  ],
};
