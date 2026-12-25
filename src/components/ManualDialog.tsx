"use client";

import { BookOpen, X } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { buttonClasses } from "./ui/ButtonLink";

export interface ManualImage {
  src: string;
  width: number;
  height: number;
}

export interface ManualItem {
  heading: string;
  body: ReactNode;
}

/** One screenshot with red numbers on it, and the explanation of each number. */
export interface ManualSection {
  alt: string;
  image: ManualImage;
  /** The same part of the screen at phone width, so the text in it stays readable. */
  phoneImage: ManualImage;
  /** Explained in order. Numbers run on from the section before. */
  items: ManualItem[];
}

export interface ManualDialogProps {
  /** Text on the button that opens the manual. */
  trigger: string;
  title: string;
  intro: string;
  sections: ManualSection[];
  /** Short reference blocks at the end. */
  notes?: ManualItem[];
}

/** Same component as `marketing-site/src/components/ManualDialog.tsx`; keep the two in step. */
/** A one page user manual that opens over the current screen, so nothing typed behind it is lost. */
export function ManualDialog({ trigger, title, intro, sections, notes = [] }: ManualDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const close = () => ref.current?.close();
  const show = () => {
    // The content must exist before the dialog opens, so focus lands on the close button.
    flushSync(() => setOpen(true));
    ref.current?.showModal();
  };
  const starts = sections.map((_, i) => 1 + sections.slice(0, i).reduce((sum, s) => sum + s.items.length, 0));

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={show} className={buttonClasses("secondary", "sm", "self-start")}>
        <BookOpen aria-hidden="true" className="size-4" />
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        // Only a press on the backdrop itself reaches the dialog element; its content fills the rest.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-0 text-fg backdrop:bg-[rgb(9_15_26/0.6)]"
      >
        {open && (
          <div>
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border bg-surface p-4 sm:px-6">
              <div className="flex flex-col gap-1">
                <h2 id={titleId} className="heading-5 text-fg">
                  {title}
                </h2>
                <p className="body-6 text-fg-muted">{intro}</p>
              </div>
              <button type="button" onClick={close} aria-label="Close guide" className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg">
                <X aria-hidden="true" className="size-5" />
              </button>
            </header>
            <div className="flex flex-col gap-8 p-4 sm:p-6">
              {sections.map((s, i) => (
                <section key={s.image.src} className="flex flex-col gap-4">
                  <Screenshot image={s.phoneImage} alt={s.alt} className="sm:hidden" />
                  <Screenshot image={s.image} alt={s.alt} className="max-sm:hidden" />
                  <ol start={starts[i]} className="flex flex-col gap-4">
                    {s.items.map((item, j) => (
                      <li key={item.heading} className="flex flex-col gap-1">
                        <h3 className="title-3 text-fg">
                          {starts[i] + j}. {item.heading}
                        </h3>
                        <div className="body-6 text-fg-muted">{item.body}</div>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
              {notes.length > 0 && (
                <div className="grid gap-6 border-t border-border pt-6 sm:grid-cols-2">
                  {notes.map((n) => (
                    <section key={n.heading} className="flex flex-col gap-2">
                      <h3 className="title-3 text-fg">{n.heading}</h3>
                      <div className="body-6 text-fg-muted">{n.body}</div>
                    </section>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

function Screenshot({ image, alt, className }: { image: ManualImage; alt: string; className: string }) {
  return (
    <div className={`overflow-hidden rounded-xl border border-border-strong bg-white ${className}`}>
      <Image src={image.src} alt={alt} width={image.width} height={image.height} sizes="(min-width: 672px) 39rem, 100vw" className="h-auto w-full" />
    </div>
  );
}
