import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./approve-suspend.json";

const pic = pictures("approve-suspend", sizes);

/** Letting a shop in, or shutting it off. */
export const approveSuspendManual: Manual = {
  id: "approve-suspend",
  label: "Approve or suspend a business",
  title: "Approve or suspend a business",
  intro: "New shops wait for you before they appear in the public directory. You can also shut off a shop, then bring it back later.",
  sections: [
    {
      ...pic("check"),
      alt: "A shop waiting for approval, numbered 1: the Details button.",
      items: [{ heading: "Check the shop first", body: <>Open <B>Businesses</B> or <B>Pending Approvals</B> from the menu, then select Details on the shop.</> }],
    },
    {
      ...pic("details"),
      alt: "The details of the shop, numbered 2 and 3: the owner and the Open Storefront button.",
      items: [
        { heading: "Look at who they are", body: "See if the owner, contact details and address look real. Call them if you are not sure." },
        { heading: "Open their page", body: "Opens the shop's booking page in a new tab." },
      ],
    },
    {
      ...pic("approve"),
      alt: "The same shop in the list, numbered 4: the Approve button.",
      items: [{ heading: "Approve", body: "The shop becomes active right away. There is no second question." }],
    },
    {
      ...pic("start"),
      alt: "An active shop, numbered 5: the Suspend button.",
      items: [{ heading: "Suspend", body: "Use this for unpaid fees or a broken rule. A box opens so you can check first." }],
    },
    {
      ...pic("suspend"),
      alt: "The suspend box, numbered 6 and 7: the reason and the Confirm suspend button.",
      items: [
        { heading: "Write the reason", body: "Optional, but helpful. It shows in this list so your team knows what happened." },
        { heading: "Confirm", body: "The shop's booking page is hidden, and its admins and staff are signed out at once." },
      ],
    },
    {
      ...pic("back"),
      alt: "A suspended shop, numbered 8: the Reactivate button.",
      items: [{ heading: "Bring it back", body: "The shop is active again and its team can sign in. Its records are kept while it is suspended." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Tell the shop yourself.</B> The system does not email them when you approve or suspend.</>,
            <><B>Both actions are recorded</B> in the Activity Log with your name.</>,
          ]}
        />
      ),
    },
  ],
};
