import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./web-inquiries.json";

const pic = pictures("web-inquiries", sizes);

/** Requests sent from the booking page. */
export const webInquiriesManual: Manual = {
  id: "web-inquiries",
  label: "Web inquiries",
  title: "Answer requests from your booking page",
  intro: "Every request a customer sends from your booking page lands here. Call them, then turn the real jobs into customers.",
  sections: [
    {
      ...pic("find"),
      alt: "Filters of the Web Inquiry Queue, numbered 1 and 2: the search box, then the status and service lists.",
      items: [
        { heading: "Find a request", body: <>Open <B>Web inquiries</B> from the menu. The newest requests are on top. Search by name, phone, email or city.</> },
        { heading: "Narrow the list", body: <>Choose <B>New</B> to see only the requests nobody has answered yet.</> },
      ],
    },
    {
      ...pic("answer"),
      alt: "A new request, numbered 3 to 7: the phone number, preferred date, and the Mark Contacted, Close and Convert to Customer buttons.",
      items: [
        { heading: "Call the customer", body: "On a phone, tap the number to call. Their notes at the bottom tell you what they need." },
        { heading: "Check the preferred date", body: "This is only what the customer asked for. Nothing is booked until you agree on a schedule with them." },
        { heading: "Mark Contacted", body: "Select this after you call or message, so your team does not contact them twice." },
        { heading: "Close", body: "Use this when the job will not push through. The request stays in the list as closed." },
        { heading: "Convert to Customer", body: "Creates a customer record with the name, contact details, address and notes already filled in." },
      ],
    },
    {
      ...pic("done"),
      alt: "A converted request, numbered 8: the View in Customer CRM button.",
      items: [{ heading: "Go on with the job", body: "Open Customers & AC units to add their aircon units and log the service." }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Convert only once.</B> A request can make just one customer, even if two people select the button.</>,
            <><B>Already a customer?</B> Search their name in Customers &amp; AC units first. Converting makes a new record even if one exists.</>,
            <><B>RA 10173 Opt-In</B> means the customer agreed to let your shop use their details for this request. Do not use them for anything else.</>,
          ]}
        />
      ),
    },
  ],
};
