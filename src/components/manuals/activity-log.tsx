import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./activity-log.json";

const pic = pictures("activity-log", sizes);

/** Who did what, and when. */
export const activityLogManual: Manual = {
  id: "activity-log",
  label: "Activity log",
  title: "Find out who did what",
  intro: "The log records sign-ins and changes across all shops. Use it when a shop asks what happened, or when something looks wrong.",
  sections: [
    {
      ...pic("find"),
      alt: "Search tools of the Activity Log, numbered 1 and 2: the search box and the Activity list.",
      items: [
        { heading: "Search", body: <>Open <B>Activity Log</B> from the menu. Type a business name or an email address.</> },
        { heading: "Choose an activity", body: "Show only one kind, such as Failed sign-in attempt." },
      ],
    },
    {
      ...pic("read"),
      alt: "One entry in the log, numbered 3 to 5: what happened, who did it and in which business, and the record.",
      items: [
        { heading: "What happened", body: "With the date and time, newest first." },
        { heading: "Who did it", body: "The person's name and the shop. System means it was not done by a signed-in person." },
        { heading: "Which record", body: "The kind of record that was changed, such as an invoice or a customer." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Nobody can edit or delete the log here,</B> including you.</>,
            <><B>Many failed sign-ins for one email</B> may mean someone is guessing the password. Call the owner and check.</>,
            <><B>Keep what you see private.</B> The log has names and email addresses.</>,
          ]}
        />
      ),
    },
  ],
};
