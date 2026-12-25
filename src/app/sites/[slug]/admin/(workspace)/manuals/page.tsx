import { ManualLibrary } from "@/components/ManualLibrary";

/** Sign-in is checked by the workspace layout; the manuals hold no shop data. */
export default function ManualGuidePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
      <section className="flex flex-col gap-1">
        <p className="caption-3 text-accent-strong">Help</p>
        <h1 className="heading-4 text-fg">Manual guide</h1>
        <p className="body-3 text-fg-muted">Choose a manual to open it here. Each one is a single page with numbered pictures.</p>
      </section>
      <ManualLibrary />
    </div>
  );
}
