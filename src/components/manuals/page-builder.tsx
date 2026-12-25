import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./page-builder.json";

const pic = pictures("page-builder", sizes);

/** The drag and drop editor of the booking page. */
export const pageBuilderManual: Manual = {
  id: "page-builder",
  label: "Page Builder",
  title: "Arrange your booking page with Page Builder",
  intro: "Add banners, stories and questions to your booking page and change their order. You need the Studio or Enterprise plan, and to be a business admin.",
  sections: [
    {
      ...pic("tools"),
      alt: "Page Builder toolbar, numbered 1 to 3: the Page Builder tab, the screen size buttons and Clean Preview.",
      items: [
        { heading: "Open Page Builder", body: <>Go to <B>Storefront settings</B> and select this tab. A working copy of your booking page shows with the tools. A computer gives you the most room.</> },
        { heading: "Preview other screens", body: "See how the page looks on a computer, tablet or phone." },
        { heading: "Hide the tools", body: <>See the page the way a customer does. Select <B>Back to Editor</B> to go on editing.</> },
      ],
    },
    {
      ...pic("add"),
      alt: "The Add panel, numbered 4 and 5: the Add tab and the Promo Banner block.",
      items: [
        { heading: "Find something to add", body: "The Add tab has blocks you write yourself, then the sections every shop has, such as Service Rates." },
        { heading: "Add a block", body: "Select it to place it at the bottom of the page, or drag it to the spot you want." },
      ],
    },
    {
      ...pic("edit"),
      alt: "The Edit panel of a Promo Banner, numbered 6 to 8: the Edit tab, the heading and text boxes, and the visual style buttons.",
      items: [
        { heading: "Edit the selected block", body: "This tab opens by itself after you add a block or select one on the page." },
        { heading: "Write your text", body: "The page changes while you type. You can also select text on the page and type there." },
        { heading: "Choose a style", body: "Use your primary color, your accent color or a plain card." },
      ],
    },
    {
      ...pic("order"),
      alt: "The Layers panel, numbered 9 and 10: the Layers tab and the buttons that move, hide, copy or remove a block.",
      items: [
        { heading: "See every block in order", body: "The Layers tab lists the page from top to bottom." },
        { heading: "Move, hide, copy or remove", body: "Use the arrows to move a block, the eye to hide it without losing it, and the trash button to remove it. Only blocks you added can be copied." },
      ],
    },
    {
      ...pic("publish"),
      alt: "Page Builder toolbar with an Unsaved changes label, numbered 11: the Publish Layout button.",
      items: [{ heading: "Publish", body: <>Customers see your changes only after this. While <B>Unsaved changes</B> shows, leaving the page loses them.</> }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Keep the Booking &amp; Inquiry Form.</B> Customers cannot send a request without it.</>,
            <><B>Reset Default</B> brings back the standard sections and removes your own blocks. It becomes final when you publish.</>,
            <><B>Rates, units, hours and contact details</B> come from the General &amp; Catalog tab. Edit them there.</>,
            <>A page can have up to 30 blocks.</>,
          ]}
        />
      ),
    },
  ],
};
