import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./bank-accounts.json";

const pic = pictures("bank-accounts", sizes);

/** The accounts a shop pays its expenses from. */
export const bankAccountsManual: Manual = {
  id: "bank-accounts",
  label: "Bank accounts",
  title: "List the bank accounts you pay from",
  intro: "Add your bank and e-wallet accounts once, then choose one when you record an expense. You need the Pro plan or higher, and only a business admin can change this list.",
  sections: [
    {
      ...pic("start"),
      alt: "The Add bank account button, numbered 1.",
      items: [{ heading: "Add an account", body: <>Open <B>Bank accounts</B> from the menu, then select this.</> }],
    },
    {
      ...pic("form"),
      alt: "The Add bank account form, numbered 2 to 7: bank or e-wallet, account name, account type, last 4 digits, notes and the Save account button.",
      items: [
        { heading: "Bank or e-wallet", body: "Such as BDO, BPI, GCash or Maya." },
        { heading: "Account name", body: "The name written on the account." },
        { heading: "Account type", body: "Savings unless you choose another." },
        { heading: "Last 4 digits", body: "Only the last 4 digits of the account number. The full number is never saved." },
        { heading: "Notes", body: "Optional, such as For supplier payments." },
        { heading: "Save", body: "Your team can choose it on expenses right away." },
      ],
    },
    {
      ...pic("card"),
      alt: "A bank account in the list, numbered 8 and 9: the Edit and Remove buttons.",
      items: [
        { heading: "Edit", body: "Fix a detail, or clear the Active box if you stopped using the account for now." },
        { heading: "Remove", body: "You are asked once more before it is removed. Old expenses still show the account they were paid from." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>The system is not connected to your bank.</B> It does not show balances or move money.</>,
            <><B>Never type a PIN, password or full account number</B> in the notes.</>,
            <><B>Staff can see this list</B> and use it on expenses, but cannot change it.</>,
          ]}
        />
      ),
    },
  ],
};
