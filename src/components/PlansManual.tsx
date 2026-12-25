import type { ReactNode } from "react";
import type { Manual, ManualItem, ManualSection } from "./ManualDialog";

const list = "flex list-disc flex-col gap-1 pl-5";
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-fg">{children}</strong>;

/** Screenshots come from `scripts/capture-manuals.mjs`; the red numbers in them match the items below. */
const shot = (name: string, height: number, phoneHeight: number) => ({
  image: { src: `/images/manuals/plans-${name}.webp`, width: 1400, height },
  phoneImage: { src: `/images/manuals/plans-${name}-phone.webp`, width: 780, height: phoneHeight },
});

const sections: ManualSection[] = [
  {
    ...shot("menu", 680, 680),
    alt: "Shop menu on the Starter plan, numbered 1 and 2: Payments without a padlock, and Expenses with a padlock.",
    items: [
      { heading: "No padlock: ready to use", body: "The page is in your plan. This picture shows a shop on Starter." },
      { heading: "Padlock: not in your plan", body: "The page stays in the menu so you know it exists. You can still select it to see what it says." },
    ],
  },
  {
    ...shot("locked", 504, 616),
    alt: "Locked page with the message Expense Tracker is not in your plan, numbered 3, and the Back to admin home button, numbered 4.",
    items: [
      {
        heading: "What a locked page shows",
        body: (
          <>
            The name can differ from the menu. For example, Bank accounts also shows <B>Expense Tracker</B>, and Quotations shows <B>Sales &amp; Invoicing</B>.
          </>
        ),
      },
      { heading: "Go back", body: "This returns you to the dashboard. Nothing in your shop has changed." },
    ],
  },
  {
    ...shot("cards", 496, 664),
    alt: "Two Operations Modules cards on the dashboard, numbered 5 and 6: AR Payment Ledger with Open, and Expense Tracker with Not in your plan.",
    items: [
      {
        heading: "The dashboard shows it too",
        body: (
          <>
            Under <B>Operations Modules</B>, cards marked Open are in your plan.
          </>
        ),
      },
      { heading: "Not in your plan", body: "These cards cannot be opened." },
    ],
  },
  {
    ...shot("branding", 852, 1132),
    alt: "Storefront settings, numbered 7 to 9: the Page Builder tab with a padlock, the Upload logo button and the brand color boxes.",
    items: [
      { heading: "Page Builder: Studio and up", body: "Everything else on this page works on every plan, except the logo and colors below." },
      { heading: "Logo: Pro and up", body: "This button has no padlock, but on Free and Starter the upload is refused." },
      { heading: "Brand colors: Pro and up", body: "On Free and Starter, a changed color stops the whole page from saving. Refresh the page to undo it. Other unsaved changes are lost too." },
    ],
  },
];

const notes: ManualItem[] = [
  {
    heading: "What each plan adds",
    body: (
      <ul className={list}>
        <li>
          <B>Free:</B> booking page, web inquiries, customers and AC units.
        </li>
        <li>
          <B>Starter:</B> service history, quotations, invoices and payments.
        </li>
        <li>
          <B>Pro:</B> logo and colors, expenses, bank accounts, chart of accounts and reports.
        </li>
        <li>
          <B>Studio:</B> Page Builder.
        </li>
        <li>
          <B>Enterprise:</B> AI page builder.
        </li>
      </ul>
    ),
  },
  {
    heading: "Change your plan",
    body: (
      <ul className={list}>
        <li>Contact ATech. You cannot change it yourself in the app.</li>
        <li>Refresh the page after ATech changes it. New pages open right away.</li>
        <li>Moving to a smaller plan locks pages but does not delete their records.</li>
      </ul>
    ),
  },
];

/** One page manual on what each plan includes and what locked pages look like. */
export const plansManual: Manual = {
  id: "plans",
  label: "Plans and locked pages",
  title: "Plans and locked pages",
  intro: "Your plan decides which pages you can use. The red numbers in each picture match the notes below it.",
  sections,
  notes,
};
