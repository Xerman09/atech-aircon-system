import type { ReactNode } from "react";
import { ManualDialog, type ManualItem, type ManualSection } from "./ManualDialog";

const list = "flex list-disc flex-col gap-1 pl-5";
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-fg">{children}</strong>;

/** Screenshots come from `scripts/capture-after-sign-up-manual.mjs`; the red numbers in them match the items below. */
const shot = (name: string, height: number, phoneHeight: number) => ({
  image: { src: `/images/manuals/after-sign-up-${name}.webp`, width: 1400, height },
  phoneImage: { src: `/images/manuals/after-sign-up-${name}-phone.webp`, width: 780, height: phoneHeight },
});

const sections: ManualSection[] = [
  {
    ...shot("pending", 762, 890),
    alt: "Shop dashboard with the Account pending platform approval notice, numbered 1.",
    items: [{ heading: "Pending: ATech is reviewing your shop", body: "Every new shop starts here. While you see this notice, you can already sign in and use everything in your plan." }],
  },
  {
    ...shot("setup", 544, 664),
    alt: "Operations Modules on the dashboard, with Storefront Customizer numbered 2 and Web Inquiries numbered 3.",
    items: [
      { heading: "Set up your shop while you wait", body: "Scroll down the dashboard and open Storefront Customizer. Add your contact details, service rates and the areas you cover." },
      { heading: "Watch for bookings", body: "Requests sent from your booking page arrive in Web Inquiries, even before you are approved." },
    ],
  },
  {
    ...shot("booking", 960, 982),
    alt: "Booking page of a pending shop, with the Workspace setup in progress notice numbered 4 and the Book a Service button numbered 5.",
    items: [
      { heading: "What customers see", body: "Until you are approved, your booking page shows this notice, and customers cannot find you in the provider directory." },
      { heading: "Customers can already book", body: "Share your booking page link and anyone who has it can send a request." },
    ],
  },
  {
    ...shot("listed", 516, 516),
    alt: "Provider directory listing Cool Breeze Aircon, numbered 6, with View booking page and Call buttons.",
    items: [
      {
        heading: "Approved: customers can find you",
        body: "Your shop appears in the provider directory, and both notices disappear. No email is sent, so check your dashboard: when the pending notice is gone, you are approved.",
      },
    ],
  },
  {
    ...shot("suspended", 600, 712),
    alt: "Workspace unavailable page with the message Business storefront not found, numbered 7.",
    items: [
      {
        heading: "Suspended: your shop is switched off",
        body: (
          <>
            Everyone in your shop is signed out. Your booking page and sign in page both show <B>Business storefront not found</B>, and you leave the directory. Your records are not deleted.
          </>
        ),
      },
    ],
  },
];

const notes: ManualItem[] = [
  {
    heading: "If you are suspended",
    body: (
      <ul className={list}>
        <li>Contact ATech to ask why and what to do next.</li>
        <li>Do not register again. That creates a separate, empty shop.</li>
        <li>Once ATech reactivates you, sign in again. Your records will be there.</li>
      </ul>
    ),
  },
  {
    heading: "If you see “not found” by surprise",
    body: (
      <ul className={list}>
        <li>Check the address for typing mistakes first.</li>
        <li>If it is correct, contact ATech.</li>
      </ul>
    ),
  },
];

/** One page manual on the pending, approved and suspended states, opened from the shop dashboard. */
export function AfterSignUpManual() {
  return <ManualDialog trigger="After sign-up guide" title="What happens after you sign up" intro="Match the red numbers in each picture to the steps below it." sections={sections} notes={notes} />;
}
