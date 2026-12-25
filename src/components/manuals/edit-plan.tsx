import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./edit-plan.json";

const pic = pictures("edit-plan", sizes);

/** What each plan costs and includes. */
export const editPlanManual: Manual = {
  id: "edit-plan",
  label: "Edit a plan",
  title: "Change what a plan costs and includes",
  intro: "Changes here affect every shop on that plan right away, so check twice before you save.",
  sections: [
    {
      ...pic("card"),
      alt: "The Pro plan card, numbered 1: the Edit Pro button.",
      items: [{ heading: "Choose a plan", body: <>Open <B>Plans &amp; Modules</B> from the menu. Each card shows how many shops are on the plan.</> }],
    },
    {
      ...pic("form"),
      alt: "The plan form, numbered 2 to 7: name and description, price, maximum users, custom logo, own web address and the Save button.",
      items: [
        { heading: "Name and description", body: "What your team and the shops see." },
        { heading: "Monthly price", body: "In pesos. It fills in the fee on new subscription bills. If you leave it blank, the bill form uses a built-in amount instead, so set the real price here. Old bills do not change." },
        { heading: "Maximum users", body: "The limit shown for this plan. Leave it blank for no limit. The system does not block extra users yet." },
        { heading: "Custom logo and colors", body: "Lets shops change their logo, brand colors and rate catalog." },
        { heading: "Own web address", body: "Lets shops use their own name in the link instead of the shared address." },
        { heading: "Save", body: "Applies to every shop on this plan." },
      ],
    },
    {
      ...pic("features"),
      alt: "The Features by Plan list, numbered 8: the switch of one feature on the Starter plan.",
      items: [{ heading: "Turn a feature on or off", body: "Select the box under a plan. It saves at once, without a Save button or a second question. Select it again to undo." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Turning a feature off hides it from shops,</B> but their records are kept. They see them again when it is turned on.</>,
            <><B>The landing page is separate.</B> Ask your developer to update the prices shown there.</>,
            <><B>To move one shop to another plan,</B> use Subscriptions instead.</>,
          ]}
        />
      ),
    },
  ],
};
