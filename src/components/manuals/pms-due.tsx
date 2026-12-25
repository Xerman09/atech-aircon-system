import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./pms-due.json";

const pic = pictures("pms-due", sizes);

/** Preventive maintenance dates and the due filters. */
export const pmsDueManual: Manual = {
  id: "pms-due",
  label: "Maintenance (PMS) due dates",
  title: "Know which units are due for maintenance",
  intro: "PMS means preventive maintenance service. Set the next date when you log a job, then check each week who you should call. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("set"),
      alt: "The Next PMS Due Date box in the service form, numbered 1 and 2: the date and the plus 6 months button.",
      items: [
        { heading: "Set the next date", body: <>It is on the <B>Log Service</B> form of a unit, and starts at 3 months from now.</> },
        { heading: "Or use a shortcut", body: "These count 3 or 6 months from the service date. Many homes clean every 6 months and busy shops every 3." },
      ],
    },
    {
      ...pic("filters"),
      alt: "Buttons at the top of Service history, numbered 3 to 5: due or overdue, overdue only and upcoming.",
      items: [
        { heading: "Due soon or late", body: <>Open <B>Service history &amp; PMS</B>. This shows units due in the next 30 days and those already late. Use it every week.</> },
        { heading: "Late only", body: "Call these customers first." },
        { heading: "All upcoming dates", body: "Every date from today on, to plan the coming months." },
      ],
    },
    {
      ...pic("due"),
      alt: "A service record that is overdue, numbered 6 and 7: the red overdue label with its date and the Open Customer Units button.",
      items: [
        { heading: "Read the label", body: "Red means the date has passed. Orange means it is due within 30 days." },
        { heading: "Open the customer", body: "Their phone number is at the top of the page. When the new job is done, log it there and set the next date." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>The dashboard</B> also lists units that are due.</>,
            <><B>Nothing is sent to customers.</B> Your team calls or messages them.</>,
            <><B>An old date can stay in the list</B> after you log a newer service on the same unit. Check the unit&apos;s latest record before you call.</>,
          ]}
        />
      ),
    },
  ],
};
