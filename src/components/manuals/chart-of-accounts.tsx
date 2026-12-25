import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./chart-of-accounts.json";

const pic = pictures("chart-of-accounts", sizes);

/** The list of accounts a bookkeeper uses. */
export const chartOfAccountsManual: Manual = {
  id: "chart-of-accounts",
  label: "Chart of accounts",
  title: "Use the chart of accounts",
  intro: "This is a list of labels your bookkeeper uses to sort money. It already has the accounts most aircon shops need. You need the Pro plan or higher.",
  sections: [
    {
      ...pic("find"),
      alt: "Tools above the account list, numbered 1 to 3: the search box, the category list and the Add GL Account button.",
      items: [
        { heading: "Search", body: <>Open <B>Chart of accounts</B> from the menu. Type a code or a name, such as fuel.</> },
        { heading: "Show one category", body: "Such as only expenses or only income." },
        { heading: "Add your own", body: "Do this only if nothing in the list fits. Ask your bookkeeper first if you have one." },
      ],
    },
    {
      ...pic("form"),
      alt: "The Add GL Account form, numbered 4 to 9: code, name, category, normal balance, subtype and description, and the Add GL account button.",
      items: [
        { heading: "Code", body: "A number near similar accounts, such as 6070 beside other operating costs. You cannot change it after you save." },
        { heading: "Name", body: "Short and clear, such as Technician uniforms." },
        { heading: "Category", body: "What kind of account it is. Check this carefully." },
        { heading: "Normal balance", body: "Chosen for you based on the category. Leave it unless your bookkeeper says otherwise." },
        { heading: "Subtype and description", body: "Optional notes that help your team choose the right account." },
        { heading: "Save", body: "Active accounts can be chosen when you record an expense." },
      ],
    },
    {
      ...pic("row"),
      alt: "An account in the list, numbered 10: the edit button.",
      items: [{ heading: "Edit or turn off an account", body: "Clear the Account is active box to stop using it. Accounts you added also have a trash button. The ones marked Aircon Default cannot be deleted." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Only a business admin can change this list.</B> Staff can look at it and use it on expenses.</>,
            <><B>Sync Aircon Defaults</B> puts back any ready-made account that is missing.</>,
            <><B>You do not have to use this.</B> Expenses and reports work without it.</>,
          ]}
        />
      ),
    },
  ],
};
