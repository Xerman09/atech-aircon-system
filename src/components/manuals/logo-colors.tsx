import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./logo-colors.json";

const pic = pictures("logo-colors", sizes);

/** The shop's logo and two brand colors. */
export const logoColorsManual: Manual = {
  id: "logo-colors",
  label: "Logo and brand colors",
  title: "Add your logo and brand colors",
  intro: "Make the booking page look like your shop. You need the Pro plan or higher, and to be a business admin.",
  sections: [
    {
      ...pic("brand"),
      alt: "Branding and Logo, numbered 1 to 3: the Upload logo button, Primary Brand Color and Accent Color.",
      items: [
        { heading: "Upload your logo", body: <>Open <B>Storefront settings</B>. Choose a JPEG, PNG or WebP picture up to 5 MB. A square logo fits best.</> },
        { heading: "Primary color", body: "Used for the main buttons and dark strips. Select the color square to pick one, or type its code, such as #0F294A." },
        { heading: "Accent color", body: "Used for small highlights and icons. Choose one that stands out from the primary color." },
      ],
    },
    {
      ...pic("preview"),
      alt: "Live preview of the top of the booking page, numbered 4.",
      items: [{ heading: "Check the preview", body: "It changes as you pick colors. The text color on your buttons is set for you so it stays readable." }],
    },
    {
      ...pic("save"),
      alt: "Bottom of Storefront settings, numbered 5: the Save storefront settings button.",
      items: [{ heading: "Save", body: "Customers see the new look only after you save." }],
    },
    {
      ...pic("result"),
      alt: "Top of the booking page with the shop logo, numbered 6: the Book a Service button in the primary color.",
      items: [{ heading: "Check your booking page", body: <>Select <B>View Storefront</B>. Look at it on your phone too, since most customers will.</> }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>To replace a logo,</B> upload a new one.</>,
            <><B>On Free and Starter,</B> your booking page keeps the standard colors.</>,
          ]}
        />
      ),
    },
  ],
};
