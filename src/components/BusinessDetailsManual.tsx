import type { ReactNode } from "react";
import type { Manual, ManualItem, ManualSection } from "./ManualDialog";

const list = "flex list-disc flex-col gap-1 pl-5";
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-fg">{children}</strong>;

/** Screenshots come from `scripts/capture-manuals.mjs`; the red numbers in them match the items below. */
const shot = (name: string, height: number, phoneHeight: number) => ({
  image: { src: `/images/manuals/business-details-${name}.webp`, width: 1400, height },
  phoneImage: { src: `/images/manuals/business-details-${name}-phone.webp`, width: 780, height: phoneHeight },
});

const sections: ManualSection[] = [
  {
    ...shot("name", 400, 400),
    alt: "Storefront settings, numbered 1 and 2: the business name and business hours boxes.",
    items: [
      {
        heading: "Business name",
        body: (
          <>
            Open <B>Storefront settings</B> from the menu. The name appears on your booking page, sign in page and printed documents. Changing it does not change your web address.
          </>
        ),
      },
      { heading: "Business hours", body: "Type them the way customers should read them. They are for information only, so customers can still send a request when you are closed." },
    ],
  },
  {
    ...shot("contact", 974, 1558),
    alt: "Contact and address boxes, numbered 3 to 6: phone and email, street address, Use my current location, and the province, city and barangay lists.",
    items: [
      { heading: "Phone and email", body: "Customers see both on your booking page and can tap them to call or email you. They do not change the email you sign in with." },
      { heading: "Street address", body: "House or building number and street only. Leave it blank if you do not want it public." },
      { heading: "Fill in the rest from your location", body: "Use this while you are at the shop, and allow location access when your browser asks. Check the result before you save." },
      { heading: "Or choose from the lists", body: "Start with the province, then the city, then the barangay. The postal code fills in by itself when it is known." },
    ],
  },
  {
    ...shot("local", 208, 384),
    alt: "Timezone and currency lists, numbered 7 and 8.",
    items: [
      { heading: "Timezone", body: "Sets the dates and times you see in the shop admin. Keep Asia/Manila if your shop is in the Philippines." },
      { heading: "Currency", body: "PHP, USD, SGD or EUR. Choose it once, before your first invoice. Changing it later changes the symbol but does not convert any price." },
    ],
  },
  {
    ...shot("save", 152, 264),
    alt: "Bottom of Storefront settings, numbered 9: the Save storefront settings button.",
    items: [{ heading: "Save", body: "Nothing changes until you select this. Then use View Storefront to check your booking page." }],
  },
  {
    ...shot("result", 238, 238),
    alt: "Contact details on the booking page, numbered 10: the phone number, email and business hours.",
    items: [{ heading: "What customers see", body: "Your phone, email and hours appear beside the booking form and in other parts of the page. Call the number once to make sure it is right." }],
  },
];

const notes: ManualItem[] = [
  {
    heading: "If you change the currency later",
    body: (
      <ul className={list}>
        <li>Edit your service rates and aircon prices yourself.</li>
        <li>Old invoices, quotations and expenses keep the currency they were made in.</li>
        <li>Reports add old and new amounts together without converting them.</li>
      </ul>
    ),
  },
  {
    heading: "Good to know",
    body: (
      <ul className={list}>
        <li>
          <B>Printed documents</B> show your business name, but not your phone, email or address.
        </li>
        <li>
          <B>Provider directory:</B> customers find you by this city and by your coverage areas.
        </li>
        <li>
          <B>Business admin only:</B> staff cannot open Storefront settings.
        </li>
      </ul>
    ),
  },
];

/** One page manual on the shop's name, hours, contact details, address, timezone and currency. */
export const businessDetailsManual: Manual = {
  id: "business-details",
  label: "Business details, hours and currency",
  title: "Business details, hours and currency",
  intro: "Keep these correct so customers can reach you. The red numbers in each picture match the steps below it.",
  sections,
  notes,
};
