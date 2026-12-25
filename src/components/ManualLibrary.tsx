"use client";

import { BookOpen, ChevronRight } from "lucide-react";
import { useState } from "react";
import { type Manual, ManualDialog } from "./ManualDialog";
import { MANUAL_GROUPS, type ManualGroup } from "./shop-manuals";

/** Every manual by topic, the shop ones unless told otherwise. Finished ones open in place; the rest show that they are on the way. */
export function ManualLibrary({ groups = MANUAL_GROUPS }: { groups?: ManualGroup[] }) {
  const [current, setCurrent] = useState<Manual | null>(null);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {groups.map((group) => (
        <section key={group.heading} aria-label={group.heading} className="rounded-xl border border-border bg-surface p-3 shadow-sm dark:shadow-none">
          <h2 className="px-3 py-2 title-2 text-fg">{group.heading}</h2>
          <ul className="flex flex-col gap-1">
            {group.entries.map((entry) =>
              typeof entry === "string" ? (
                <li key={entry} className="flex min-h-11 items-center justify-between gap-3 px-3 py-2 body-6 text-fg-muted">
                  <span>{entry}</span>
                  <span className="shrink-0 rounded-md bg-surface-muted px-2 py-0.5 caption-5">Coming soon</span>
                </li>
              ) : (
                <li key={entry.id}>
                  {/* The browser returns focus here when the manual closes. */}
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setCurrent(entry)}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left body-6 font-semibold text-fg transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <BookOpen aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                    <span className="min-w-0 flex-1">{entry.label}</span>
                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-fg-muted" />
                  </button>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
      {current && <ManualDialog manual={current} onClose={() => setCurrent(null)} />}
    </div>
  );
}
