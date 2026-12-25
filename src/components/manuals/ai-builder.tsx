import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./ai-builder.json";

const pic = pictures("ai-builder", sizes);

/** The AI and Code panels of Page Builder. */
export const aiBuilderManual: Manual = {
  id: "ai-builder",
  label: "AI page builder and custom code",
  title: "Build your page with AI or custom code",
  intro: "Describe the booking page you want and let AI write the first version. The AI tab needs the Enterprise plan. The Code tab comes with Studio and Enterprise.",
  sections: [
    {
      ...pic("ask"),
      alt: "The AI panel, numbered 1 to 6: the AI tab, quick ideas, style preset, the description box, the brand colors checkbox and the Generate button.",
      items: [
        { heading: "Open the AI tab", body: <>Go to <B>Storefront settings</B>, then <B>Page Builder</B>, then <B>AI</B>.</> },
        { heading: "Start from an idea", body: "Select one to fill in the description, then change the words to fit your shop." },
        { heading: "Choose a style", body: "The style guides the look and tone of the page." },
        { heading: "Describe your page", body: "Mention your promo, services, warranty and usual customers. You can write up to 800 characters." },
        { heading: "Keep or change your colors", body: "Clear this box if you already have brand colors you want to keep." },
        { heading: "Generate", body: "This replaces every block in the editor. Your live page stays the same for now." },
      ],
    },
    {
      ...pic("result"),
      alt: "The message after generating, numbered 7: a short summary of what was made.",
      items: [{ heading: "Read what was made", body: "The new page shows right away. Check every price, discount and promise, because AI can write things your shop does not offer." }],
    },
    {
      ...pic("publish"),
      alt: "Page Builder toolbar, numbered 8 and 9: Clean Preview and Publish Layout.",
      items: [
        { heading: "Look at the whole page", body: "Fix the text in the Edit tab, or change your description and generate again." },
        { heading: "Publish when it is right", body: "To keep your old page instead, leave without publishing." },
      ],
    },
    {
      ...pic("code"),
      alt: "The Code panel, numbered 10 and 11: the Code tab and the Additional CSS box.",
      items: [
        { heading: "Custom code, if you need it", body: "You can skip this tab. It is for people who know CSS." },
        { heading: "Additional CSS", body: "Changes the look of the whole page, up to 15,000 characters. Clear the box and publish to undo it." },
      ],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Do not type private details</B> such as customer names or phone numbers in the description.</>,
            <><B>Page Layout JSON</B> is an advanced copy of all your blocks. Change it only with help from a developer.</>,
            <><B>For your own HTML,</B> add a Custom HTML / CSS block from the Add tab.</>,
          ]}
        />
      ),
    },
  ],
};
