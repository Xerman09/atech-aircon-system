import { ManualLibrary } from "@/components/ManualLibrary";
import { SUPER_MANUAL_GROUPS } from "@/components/super-manuals";

/** Sign-in is checked by the portal layout; the manuals hold no business data. */
export default function SuperAdminManualGuidePage() {
  return (
    <>
      <section className="flex flex-col gap-1">
        <p className="caption-3 text-accent-strong">Help</p>
        <h1 className="heading-4 text-fg">Manual guide</h1>
        <p className="body-3 text-fg-muted">Choose a manual to open it here. Each one is a single page with numbered pictures.</p>
      </section>
      <ManualLibrary groups={SUPER_MANUAL_GROUPS} />
    </>
  );
}
