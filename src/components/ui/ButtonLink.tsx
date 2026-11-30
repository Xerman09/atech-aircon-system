import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "accent" | "secondary" | "ghost";
type Size = "md" | "sm";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-center transition-[background-color,color,border-color,transform] duration-300 ease-base active:scale-[0.98] focus-visible:outline-offset-2";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-[color-mix(in_oklab,var(--primary)_86%,black)] dark:hover:bg-[color-mix(in_oklab,var(--primary)_86%,white)]",
  accent: "bg-accent-strong text-on-accent hover:bg-[color-mix(in_oklab,var(--accent-strong)_86%,black)]",
  secondary: "border border-border-strong bg-surface text-fg hover:bg-surface-muted",
  ghost: "text-accent-strong underline-offset-4 hover:underline",
};

const sizes: Record<Size, string> = {
  md: "button-md",
  sm: "button-sm",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", extra = ""): string {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
