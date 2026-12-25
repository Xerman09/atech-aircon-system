import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./overview-health.json";

const pic = pictures("overview-health", sizes);

/** The daily check for the ATech team. */
export const overviewHealthManual: Manual = {
  id: "overview-health",
  label: "Overview and System Health",
  title: "Check the platform each day",
  intro: "Two pages tell you what needs attention: Overview shows the shops, and System Health shows if the platform is working.",
  sections: [
    {
      ...pic("numbers"),
      alt: "Number cards on the Overview page, numbered 1 to 4: total businesses, pending approval, active storefronts and shop users.",
      items: [
        { heading: "Total businesses", body: <>Open <B>Overview</B> from the menu. The small line shows how many signed up in the last 30 days.</> },
        { heading: "Pending approval", body: "Shops waiting for you. Select this card to list only those shops, and select it again to list all." },
        { heading: "Active storefronts", body: "Approved shops, with how many are paying and how many are on a free trial." },
        { heading: "Shop users", body: "Everyone with a sign-in, plus the number of suspended and past due shops." },
      ],
    },
    {
      ...pic("find"),
      alt: "Search and filters above the business list, numbered 5 and 6: the search box and three filter lists.",
      items: [
        { heading: "Search", body: "Type a shop name, email or city." },
        { heading: "Filter", body: "Show only one account status, plan or billing status. You can use more than one filter together." },
      ],
    },
    {
      ...pic("health"),
      alt: "Status cards on the System Health page, numbered 7 to 9: overall status, business records and file uploads, and platform time.",
      items: [
        { heading: "Overall status", body: <>Open <B>System Health</B> from the menu. It should say All systems working.</> },
        { heading: "Records and uploads", body: "If one is not working, shops may be unable to sign in or save pictures. Tell your developer right away." },
        { heading: "Platform time", body: "The date and time the system uses. If it is wrong, tell your developer." },
      ],
    },
    {
      ...pic("totals"),
      alt: "The Activity Totals box, numbered 10.",
      items: [{ heading: "Activity totals", body: "People signed in now, plus all inquiries, invoices and activities recorded across every shop." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>The numbers do not refresh by themselves.</B> Reload the page to see the latest.</>,
            <><B>Times follow your own time zone,</B> shown under Your Account on System Health.</>,
          ]}
        />
      ),
    },
  ],
};
