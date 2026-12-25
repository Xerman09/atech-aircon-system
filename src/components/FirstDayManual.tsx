import type { ReactNode } from "react";
import type { Manual, ManualItem, ManualSection } from "./ManualDialog";

const list = "flex list-disc flex-col gap-1 pl-5";
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-fg">{children}</strong>;

/** Screenshots come from `scripts/capture-manuals.mjs`; the red numbers in them match the items below. */
const shot = (name: string, height: number, phoneHeight: number) => ({
  image: { src: `/images/manuals/first-day-${name}.webp`, width: 1400, height },
  phoneImage: { src: `/images/manuals/first-day-${name}-phone.webp`, width: 780, height: phoneHeight },
});

const sections: ManualSection[] = [
  {
    ...shot("details", 700, 700),
    alt: "Storefront settings, numbered 1 and 2: the business hours box, and the tagline and about boxes.",
    items: [
      {
        heading: "Add your business hours",
        body: (
          <>
            Open <B>Storefront settings</B> from the menu. Type your hours the way customers should read them.
          </>
        ),
      },
      { heading: "Describe your shop", body: "The tagline is one short line at the top of your booking page. Use About for a few sentences on your experience and services." },
    ],
  },
  {
    ...shot("areas", 534, 890),
    alt: "Service Coverage Areas, numbered 3 and 4: the Add city button and the barangays box.",
    items: [
      { heading: "Add each city you serve", body: "Customers searching the provider directory for that city can then find you. Use the full name, such as City of Marikina." },
      { heading: "List the barangays", body: "Separate them with commas." },
    ],
  },
  {
    ...shot("rates", 1138, 1218),
    alt: "Service Rates, numbered 5 and 6: the Add service rate button and the price box.",
    items: [
      { heading: "Add your services", body: "Start with the ones customers ask for most, such as cleaning, repair and installation." },
      { heading: "Set the price", body: "Customers see it on your booking page, so use your usual starting price. The unit says what it covers, such as per unit." },
    ],
  },
  {
    ...shot("save", 152, 264),
    alt: "Bottom of Storefront settings, numbered 7 and 8: the Save storefront settings and View Storefront buttons.",
    items: [
      { heading: "Save", body: "Nothing is kept until you select this. If you leave the page first, your changes are lost." },
      { heading: "Check your booking page", body: "Read it as a customer would. Then send yourself a test booking with the form on that page." },
    ],
  },
  {
    ...shot("booking", 680, 1064),
    alt: "Web inquiries showing a test booking, numbered 9 and 10: the customer name and the Close button.",
    items: [
      {
        heading: "Find your test booking",
        body: (
          <>
            It appears in <B>Web inquiries</B>. No email is sent for new bookings, so check this page every day.
          </>
        ),
      },
      {
        heading: "Close the test",
        body: (
          <>
            For a real booking, call the customer, then select <B>Convert to Customer</B> to save their details.
          </>
        ),
      },
    ],
  },
  {
    ...shot("customers", 1206, 1486),
    alt: "Customers page, numbered 11 and 12: the Add Customer button and the Manage AC Units button.",
    items: [
      {
        heading: "Add your regular customers",
        body: (
          <>
            Open <B>Customers &amp; AC units</B>. Only the name is required, but add the phone number and address so your technicians can use them.
          </>
        ),
      },
      { heading: "Add their aircon units", body: "Record the brand and room of each unit. Service records are kept per unit." },
    ],
  },
];

const notes: ManualItem[] = [
  {
    heading: "Also check",
    body: (
      <ul className={list}>
        <li>Your phone number, email and address, copied from your sign-up, are on the same settings page.</li>
        <li>Your booking page link. Copy it from your browser and post it where customers find you.</li>
      </ul>
    ),
  },
  {
    heading: "Good to know",
    body: (
      <ul className={list}>
        <li>
          <B>Every plan</B> includes these steps, even Free.
        </li>
        <li>
          <B>Still pending?</B> You can do all of this before ATech approves your shop. The provider directory lists you after approval.
        </li>
        <li>
          <B>Business admin only:</B> staff cannot open Storefront settings.
        </li>
      </ul>
    ),
  },
];

/** One page checklist for a new shop: fill in the booking page, test it, and add the first customers. */
export const firstDayManual: Manual = {
  id: "first-day",
  label: "First-day checklist",
  title: "Your first-day checklist",
  intro: "Do these once, in order. The red numbers in each picture match the steps below it.",
  sections,
  notes,
};
