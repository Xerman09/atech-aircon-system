import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./subscriptions-reminders.json";

const pic = pictures("subscriptions-reminders", sizes);

/** A shop's plan, and reminders for bills that are almost due. */
export const subscriptionsRemindersManual: Manual = {
  id: "subscriptions-reminders",
  label: "Subscriptions and reminders",
  title: "Change a shop's plan and send payment reminders",
  intro: "Move a shop to another plan, keep its billing status right, and remind shops before their bill is due.",
  sections: [
    {
      ...pic("find"),
      alt: "Top of the Subscriptions page, numbered 1 and 2: the Past Due tab and the number of shops on each plan.",
      items: [
        { heading: "Choose a billing status", body: <>Open <B>Subscriptions</B> from the menu, then pick a tab, such as Past Due.</> },
        { heading: "Or choose a plan", body: "Select a card to list only the shops on that plan." },
      ],
    },
    {
      ...pic("shop"),
      alt: "A shop in the list, numbered 3: the Plan button.",
      items: [{ heading: "Open its subscription", body: "Select Plan on the shop you want to change." }],
    },
    {
      ...pic("change"),
      alt: "The subscription form, numbered 4 to 7: plan, billing status, expiry date and the Save subscription button.",
      items: [
        { heading: "Plan", body: "The shop gets the features of this plan as soon as you save." },
        { heading: "Billing status", body: "Free trial, active, past due and so on. This is for your own tracking." },
        { heading: "Expiry date", body: "Optional. When the paid period ends." },
        { heading: "Save", body: "Tell the shop about the change, because no email is sent." },
      ],
    },
    {
      ...pic("remind"),
      alt: "The Due Soon tab, numbered 8 to 11: the tab, the number of days, Remind all and Send reminder.",
      items: [
        { heading: "See bills almost due", body: <>Open <B>Revenue &amp; Unpaid</B> from the menu, then this tab.</> },
        { heading: "How many days ahead", body: "Look further ahead or show only the nearest bills." },
        { heading: "Remind all", body: "Emails every shop in this list that was not reminded today. You are asked once more before anything is sent." },
        { heading: "Remind one shop", body: "Emails the shop's admins and its contact email." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>A shop is not locked when its plan expires.</B> Suspend it if it must stop using the system.</>,
            <><B>Moving to a lower plan hides features,</B> but the shop&apos;s records are kept.</>,
            <><B>Read any note in the Due Soon tab.</B> It tells you if reminder emails are in test mode or not set up yet.</>,
          ]}
        />
      ),
    },
  ],
};
