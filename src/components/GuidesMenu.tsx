"use client";

import { BookOpen } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { type Manual, ManualDialog } from "./ManualDialog";

/** Top bar button for the user manuals: a list when there are several, or straight to the manual when there is one. */
export function GuidesMenu({ label, shortLabel = label, manuals }: { label: string; /** Used on phones. */ shortLabel?: string; manuals: Manual[] }) {
  const [listOpen, setListOpen] = useState(false);
  const [current, setCurrent] = useState<Manual | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const only = manuals.length === 1 ? manuals[0] : null;

  useEffect(() => {
    if (!listOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setListOpen(false);
      buttonRef.current?.focus();
    }
    function onPointerDown(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setListOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [listOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup={only ? "dialog" : undefined}
        aria-expanded={only ? undefined : listOpen}
        aria-controls={listOpen ? listId : undefined}
        onClick={() => (only ? setCurrent(only) : setListOpen((prev) => !prev))}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-accent-strong bg-surface px-3 title-4 text-accent-strong transition-colors duration-200 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <BookOpen aria-hidden="true" className="size-4 shrink-0" />
        <span className="max-[359px]:hidden sm:hidden">{shortLabel}</span>
        <span className="hidden sm:inline">{label}</span>
      </button>

      {/* On phones the list reaches over the profile button beside this one, or it would run off the left edge. */}
      {listOpen && (
        <div id={listId} className="absolute -right-20 z-40 mt-2 max-h-[calc(100dvh-6rem)] w-64 overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-1.5 shadow-lg sm:right-0 dark:shadow-none">
          <p className="px-3 py-2 caption-5 font-semibold text-fg-muted">User guides</p>
          <ul className="flex flex-col gap-0.5">
            {manuals.map((manual) => (
              <li key={manual.id}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setListOpen(false);
                    setCurrent(manual);
                  }}
                  className="flex min-h-11 w-full items-center rounded-lg px-3 py-2 text-left body-6 font-medium text-fg transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {manual.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {current && (
        <ManualDialog
          manual={current}
          onClose={() => {
            setCurrent(null);
            buttonRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
