import type { ReactNode } from "react";
import type { ManualImage } from "../ManualDialog";

/** The name of a button, box or page in a manual. */
export const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-fg">{children}</strong>;

/** Bullets for the short notes at the end of a manual. */
export function Points({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/**
 * The pictures of one manual. `sizes` is the `<id>.json` that `scripts/capture-manuals.mjs` writes when it takes them:
 * width and height of the wide picture, then of the phone one.
 */
export function pictures<Name extends string>(id: string, sizes: Record<Name, number[]>) {
  return (name: Name): { image: ManualImage; phoneImage: ManualImage } => {
    const [width, height, phoneWidth, phoneHeight] = sizes[name];
    const src = `/images/manuals/${id}-${name}`;
    return { image: { src: `${src}.webp`, width, height }, phoneImage: { src: `${src}-phone.webp`, width: phoneWidth, height: phoneHeight } };
  };
}
