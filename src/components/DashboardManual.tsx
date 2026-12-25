import type { ReactNode } from "react";
import type { Manual, ManualItem, ManualSection } from "./ManualDialog";

const list = "flex list-disc flex-col gap-1 pl-5";
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-fg">{children}</strong>;

/** Screenshots come from `scripts/capture-manuals.mjs`; the red numbers in them match the items below. */
const shot = (name: string, width: number, height: number, phoneHeight: number) => ({
  image: { src: `/images/manuals/dashboard-${name}.webp`, width, height },
  phoneImage: { src: `/images/manuals/dashboard-${name}-phone.webp`, width: 780, height: phoneHeight },
});

const sections: ManualSection[] = [
  {
    ...shot("top", 1536, 426, 474),
    alt: "Top of the dashboard, numbered 1 to 3: the menu button, the Guides button and the profile button.",
    items: [
      { heading: "Menu button", body: "On a computer, the menu is on the left and this button hides or shows it. On a phone or tablet, select it to open the menu." },
      { heading: "Guides", body: "Opens the list of user guides from any page. The Dashboard guide button beside your name opens this one." },
      { heading: "Your profile", body: "Change the theme, open your booking page or sign out." },
    ],
  },
  {
    ...shot("menu", 1400, 2232, 2232),
    alt: "Shop menu, numbered 4 to 10: Customers, Money, a page with a padlock, Reports, Settings, Help and Your shop.",
    items: [
      { heading: "Customers", body: "Booking requests from your website, your customers and their aircon units, and service records." },
      { heading: "Money", body: "Quotations, invoices, payments and expenses." },
      { heading: "Padlock", body: "This page is not in your plan yet. Contact ATech to upgrade." },
      { heading: "Reports", body: "Who still owes you, and your sales and net income." },
      { heading: "Settings", body: "Your shop details, services and prices. Only a business admin sees this, not staff." },
      { heading: "Help", body: "The Manual guide lists every user manual in one place." },
      { heading: "Your shop", body: "Opens the booking page your customers see, in a new tab." },
    ],
  },
  {
    ...shot("cards", 1400, 1120, 2208),
    alt: "Dashboard number cards, numbered 11 to 16: today's jobs, web inquiries, due PMS, outstanding balance, this month's sales, and customers and units.",
    items: [
      { heading: "Today's Scheduled Jobs", body: "Service records dated today, except cancelled ones. Select any card to open its page." },
      { heading: "Pending Web Inquiries", body: "Booking requests you have not turned into a customer or closed yet." },
      { heading: "Due / Overdue PMS (30d)", body: "Preventive maintenance that is late or due in the next 30 days." },
      { heading: "Outstanding AR Balance", body: "Everything customers still owe you, from any month." },
      { heading: "This month's money", body: "Sales you billed, payments you received and expenses you recorded since the 1st of this month." },
      { heading: "Customers & AC Units", body: "The first number is your customers. The second is their registered aircon units." },
    ],
  },
  {
    ...shot("lists", 1400, 1360, 1360),
    alt: "Dashboard lists, numbered 17 to 19: today's scheduled jobs, pending web inquiries and due PMS reminders.",
    items: [
      { heading: "Jobs for today", body: "The customer, the unit, the service and the technician. Shows up to 10." },
      { heading: "People waiting for your reply", body: "The newest 8 booking requests, with their phone numbers." },
      { heading: "Units to service soon", body: "The 8 most urgent. Red means overdue. Call these customers to book their next visit." },
    ],
  },
  {
    ...shot("map", 1400, 1108, 1320),
    alt: "Customer service map, numbered 20 and 21: the map with customer pins and the Route button.",
    items: [
      { heading: "Customer map", body: "Each blue pin is a customer whose location you saved. Select a pin for the name, area and number of units." },
      { heading: "Route", body: "Opens Google Maps with directions to that customer, in a new tab." },
    ],
  },
];

const notes: ManualItem[] = [
  {
    heading: "Each morning, check",
    body: (
      <ul className={list}>
        <li>Jobs for today, and who is assigned.</li>
        <li>New web inquiries to call back.</li>
        <li>Units with overdue maintenance.</li>
      </ul>
    ),
  },
  {
    heading: "Good to know",
    body: (
      <ul className={list}>
        <li>
          <B>New numbers:</B> refresh the page to update them.
        </li>
        <li>
          <B>All zeros:</B> normal for a new shop. They fill in as you add records.
        </li>
        <li>
          <B>Already serviced:</B> an old PMS reminder can stay on the list after a newer visit.
        </li>
        <li>
          <B>Operations Modules:</B> the bottom of the page has bigger buttons to the main pages.
        </li>
      </ul>
    ),
  },
];

/** One page tour of the shop menu and dashboard. */
export const dashboardManual: Manual = {
  id: "dashboard",
  label: "Menu and dashboard",
  title: "How to use the menu and dashboard",
  intro: "Match the red numbers in each picture to the steps below it.",
  sections,
  notes,
};
