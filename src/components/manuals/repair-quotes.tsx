import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./repair-quotes.json";

const pic = pictures("repair-quotes", sizes);

/** Quotations for repairs, with photos of the damage. */
export const repairQuotesManual: Manual = {
  id: "repair-quotes",
  label: "Repair quotations with photos",
  title: "Quote a repair and show photos of the damage",
  intro: "Photos of the broken part help the client understand the price. They print on the quotation. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("start"),
      alt: "Buttons above the quotation list, numbered 1: the New Repair Quote button.",
      items: [{ heading: "Start a repair quotation", body: <>Open <B>Quotations</B> from the menu, then select this. The form opens with repair wording.</> }],
    },
    {
      ...pic("work"),
      alt: "The repair quotation form, numbered 2 to 5: client name, subject and opening letter, description of the repair and its price.",
      items: [
        { heading: "Client", body: "Type the name, or choose a saved customer from the list above this box." },
        { heading: "Subject and letter", body: "You can keep these, or say which unit has the problem." },
        { heading: "Describe the repair", body: "Replace the sample line. Name the part, the work and how many units, such as Replace run capacitor and labor, 1 unit." },
        { heading: "Price", body: "Replace the sample price. Add another line if you want to show parts and labor apart." },
      ],
    },
    {
      ...pic("add"),
      alt: "The photo part of the form, numbered 6 and 7: Attach Photos and Photo Caption.",
      items: [
        { heading: "Add photos", body: "Choose up to 6 photos in JPEG, PNG or WebP, 5 MB each at most. On a phone you can also use the camera." },
        { heading: "Write a caption", body: "Say what the photos show. The caption goes on every photo you add in the same save, so use one that fits them all." },
      ],
    },
    {
      ...pic("photos"),
      alt: "Two saved photos of a repair quotation, numbered 8: the trash button of the first photo.",
      items: [{ heading: "Change photos later", body: <>Select <B>Edit</B> on the quotation to see its photos. The trash button removes a photo right away.</> }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Need a different caption for each photo?</B> Save with one photo, then edit the quotation and add the next.</>,
            <><B>The other boxes</B> work the same as in the guide Maintenance quotations.</>,
            <><B>Ask before you take photos</B> inside a home, and keep people and private things out of the picture.</>,
          ]}
        />
      ),
    },
  ],
};
