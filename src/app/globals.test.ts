import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(process.cwd(), "src");
const css = readFileSync(join(src, "app/globals.css"), "utf8");

describe("status colors", () => {
  // Tailwind silently skips classes for colors that are not defined, so a missing one shows as plain text.
  it.each(["danger", "destructive", "warning", "success"])("defines %s in both themes when components use it", (name) => {
    const used = (readdirSync(src, { recursive: true }) as string[]).some((f) => f.endsWith(".tsx") && new RegExp(`(text|bg|border)-${name}\\b`).test(readFileSync(join(src, f), "utf8")));
    expect(used).toBe(true);
    expect(css).toContain(`--color-${name}: var(--${name});`);
    expect(css.match(new RegExp(`^  --${name}: #`, "gm"))).toHaveLength(2);
  });
});
