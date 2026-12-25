import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./service-report.json";

const pic = pictures("service-report", sizes);

/** The printable Service Report of one job. */
export const serviceReportManual: Manual = {
  id: "service-report",
  label: "Print a Service Report",
  title: "Print a Service Report",
  intro: "Give the customer a signed page that says what was done to their unit. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("open"),
      alt: "A service record, numbered 1: the Print Service Report button.",
      items: [{ heading: "Open the report", body: <>Go to <B>Service history &amp; PMS</B> and find the job. You can also open it from the customer, under <B>Services Done</B>.</> }],
    },
    {
      ...pic("check"),
      alt: "Top of the Service Report, numbered 2 to 4: the report number, the works performed checklist and the Others line.",
      items: [
        { heading: "Check the details", body: "The number, customer, date and unit come from the service record." },
        { heading: "Tick the work you did", body: "Some boxes are ticked for you based on the service type. Clear any work that was not done." },
        { heading: "Others", body: "Starts with the parts you listed. Add anything the checklist does not have." },
      ],
    },
    {
      ...pic("result"),
      alt: "Bottom of the Service Report, numbered 5 to 7: the unit condition choices, notes and the signature spaces.",
      items: [
        { heading: "Unit condition", body: "Choose how you left the unit." },
        { heading: "Notes", body: "These are the remarks, refrigerant and next PMS date you saved with the job." },
        { heading: "Signatures", body: "Leave these blank and sign them on paper with the customer. You can change the technician's position before you print." },
      ],
    },
    {
      ...pic("print"),
      alt: "Top of the report window, numbered 8: the Print / Save as PDF button.",
      items: [{ heading: "Print or save", body: <>Your browser&apos;s print window opens. Choose your printer, or choose <B>Save as PDF</B> to send it by email or chat.</> }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Print before you close.</B> What you tick or type in this window is not saved.</>,
            <><B>Contact No.</B> on the report is the customer&apos;s phone number.</>,
            <><B>The report shows no prices.</B> Use an invoice to bill the job.</>,
          ]}
        />
      ),
    },
  ],
};
