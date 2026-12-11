import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { RESERVED_SLUGS, isValidSlug } from "./routing";

/**
 * Guards against the shop-address rules drifting from the API, which is the source of truth
 * (api/src/Registration/SlugPolicy.php). Reads the PHP file from the sibling api/ checkout, or
 * from SLUG_POLICY_PATH. Skipped when neither exists, e.g. in this repo's own CI.
 */
const here = dirname(fileURLToPath(import.meta.url));
const policyPath = process.env.SLUG_POLICY_PATH ?? resolve(here, "../../../api/src/Registration/SlugPolicy.php");
const available = existsSync(policyPath);

function readPolicy() {
  const php = readFileSync(policyPath, "utf8");
  const reservedBlock = /RESERVED\s*=\s*\[([\s\S]*?)\];/.exec(php)?.[1] ?? "";
  const reserved = [...reservedBlock.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  const min = Number(/const MIN\s*=\s*(\d+)/.exec(php)?.[1]);
  const max = Number(/const MAX\s*=\s*(\d+)/.exec(php)?.[1]);
  const pattern = /preg_match\('\/(.+?)\/', \$slug\)/.exec(php)?.[1] ?? "";
  return { reserved, min, max, pattern: new RegExp(pattern) };
}

describe.skipIf(!available)("slug rules match the API SlugPolicy", () => {
  const policy = available ? readPolicy() : { reserved: [], min: 0, max: 0, pattern: /$^/ };
  const apiAccepts = (slug: string) =>
    slug.length >= policy.min && slug.length <= policy.max && policy.pattern.test(slug) && !policy.reserved.includes(slug) && !slug.startsWith("xn--");

  it("parses the API policy", () => {
    expect(policy.reserved.length).toBeGreaterThan(10);
    expect(policy.min).toBeGreaterThan(0);
    expect(policy.max).toBeGreaterThan(policy.min);
  });

  it("has the same reserved names", () => {
    expect([...RESERVED_SLUGS].sort()).toEqual(policy.reserved);
  });

  it("accepts and rejects exactly the same addresses", () => {
    const samples = [
      ...policy.reserved,
      "ab", "abc", "a".repeat(policy.max), "a".repeat(policy.max + 1), "cool-air", "cool--air", "-cool", "cool-",
      "Cool", "cool_air", "cool.air", "xn--abc", "manila-hvac-24", "123", "admin-shop", "www1",
    ];
    for (const slug of samples) {
      expect({ slug, ok: isValidSlug(slug) }).toEqual({ slug, ok: apiAccepts(slug) });
    }
  });
});
