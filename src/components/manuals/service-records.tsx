import type { Manual } from "../ManualDialog";
import { B, pictures, Points } from "./kit";
import sizes from "./service-records.json";

const pic = pictures("service-records", sizes);

/** Logging the work done on a unit. */
export const serviceRecordsManual: Manual = {
  id: "service-records",
  label: "Service records",
  title: "Log a service on an aircon unit",
  intro: "Record every cleaning, repair and installation, so you always know what was done to a unit and who did it. You need the Starter plan or higher.",
  sections: [
    {
      ...pic("start"),
      alt: "An aircon unit, numbered 1: the Log Service button.",
      items: [{ heading: "Choose the unit", body: <>In <B>Customers &amp; AC units</B>, select <B>Manage AC Units</B> on the customer, then this button on the right unit. Add the unit first if it is not there.</> }],
    },
    {
      ...pic("job"),
      alt: "Top of the service form, numbered 2 to 6: date and service type, technician, job status, parts used, and refrigerant type and weight.",
      items: [
        { heading: "Date and service type", body: "The date is today unless you change it. Choose the type that fits best, such as General Cleaning or Repair." },
        { heading: "Technician", body: "Type the name of the person who did the work. It prints on the Service Report." },
        { heading: "Job status", body: "Choose completed for finished work. Choose scheduled for a job on a later date, and it shows on the dashboard that day." },
        { heading: "Parts used", body: "List what you replaced. This is a note only. To bill for the parts, add them to the invoice." },
        { heading: "Refrigerant", body: "Fill in the type and the kilos only if you charged freon." },
      ],
    },
    {
      ...pic("finish"),
      alt: "Bottom of the service form, numbered 7 to 9: next PMS date, remarks and the Save Service Log button.",
      items: [
        { heading: "Next maintenance date", body: "Set to 3 months from now. Change it, or clear it if the unit does not need one." },
        { heading: "Remarks", body: "What you found and what you did. The customer can read this on the Service Report." },
        { heading: "Save", body: "Read it once more first. A saved record cannot be edited." },
      ],
    },
    {
      ...pic("find"),
      alt: "Filters of the service history page, numbered 10: the search box, service type and job status lists.",
      items: [{ heading: "Find it again", body: <>Open <B>Service history &amp; PMS</B> from the menu to see the services of all customers.</> }],
    },
  ],
  notes: [
    {
      heading: "Good to know",
      body: (
        <Points
          items={[
            <><B>Made a mistake?</B> Add a new record with the right details and say so in the remarks.</>,
            <><B>A scheduled job</B> stays scheduled. When the work is done, log it as a new completed service.</>,
            <><B>Logging a service does not bill the customer.</B> Make a job order or invoice for that.</>,
          ]}
        />
      ),
    },
  ],
};
