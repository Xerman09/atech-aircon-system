import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./book-service.json";

const pic = pictures("book-service", sizes);

/** For customers: opened from the booking form of every shop. */
export const bookServiceManual: Manual = {
  id: "book-service",
  label: "Book a service",
  title: "How to book an aircon service",
  intro: "Send a request in a few minutes. You do not need an account, and you do not pay anything here.",
  sections: [
    {
      ...pic("page"),
      alt: "The service rates on a sample shop's page, numbered 1 and 2: the list and one service with its price.",
      items: [
        { heading: "Look at the services", body: "Scroll the shop's page to see what it offers and which areas it covers." },
        { heading: "Check one service", body: "Each box shows what is included and the price. Shops set their own rates. The final price can change after the technician sees your unit, so ask first." },
      ],
    },
    {
      ...pic("you"),
      alt: "Top of the booking form, numbered 3 to 5: name, phone and email, service needed and preferred date.",
      items: [
        { heading: "Your name and number", body: "The shop will use this to reach you, so check the number. Email is optional." },
        { heading: "Service you need", body: "Not sure? Choose Inspection / Diagnostics or Other Request." },
        { heading: "Date you prefer", body: "Optional. This is a request, not a confirmed schedule." },
      ],
    },
    {
      ...pic("send"),
      alt: "Rest of the booking form, numbered 6 to 9: address, notes, privacy consent and the Submit inquiry button.",
      items: [
        { heading: "Your address", body: "Fill it in with your current location, or choose each part from the lists. Add your street, unit or building." },
        { heading: "Details about your aircon", body: "Write the number of units, the type, and what is wrong." },
        { heading: "Privacy consent", body: "Tick this box so the shop may use your details to answer your request. You cannot send the form without it." },
        { heading: "Send it", body: <>You will see <B>Inquiry Received</B> and a reference number. Keep that number.</> },
      ],
    },
  ],
  notes: [
    {
      heading: "What happens next",
      body: (
        <Points
          items={[
            <><B>The shop contacts you</B> to confirm the date and price. Your booking is final only after that.</>,
            <><B>In a hurry, or made a mistake?</B> Call or email the shop using the contact details on its page.</>,
            <><B>Never send a password, PIN or one-time code</B> to anyone who says they are from the shop.</>,
          ]}
        />
      ),
    },
  ],
};
