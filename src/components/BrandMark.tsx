import { Snowflake } from "lucide-react";

export function BrandMark({ label = "ATech Aircon" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary text-on-primary">
        <Snowflake aria-hidden="true" className="size-5 text-accent" />
      </span>
      <span className="title-2 font-semibold tracking-tight text-fg">{label}</span>
    </span>
  );
}
