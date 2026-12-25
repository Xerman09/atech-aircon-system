import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { GuidesMenu } from "./GuidesMenu";
import { signInManual } from "./SignInManual";
import { SHOP_MANUALS } from "./shop-manuals";
import { SUPER_MANUALS } from "./super-manuals";

// jsdom does not open native dialogs.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    act(() => void this.dispatchEvent(new Event("close")));
  };
});

describe("guides menu", () => {
  it("lists every shop manual, opens the chosen one in place and returns focus when closed", async () => {
    render(<GuidesMenu label="Guides" manuals={SHOP_MANUALS} />);
    const button = screen.getByRole("button", { name: "Guides" });
    await userEvent.click(button);
    for (const m of SHOP_MANUALS) expect(screen.getByRole("button", { name: m.label })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: SHOP_MANUALS[0].label }));
    const dialog = screen.getByRole("dialog", { name: SHOP_MANUALS[0].title });
    expect(screen.queryByText("User guides")).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Close guide" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("closes the list with Escape", async () => {
    render(<GuidesMenu label="Guides" manuals={SHOP_MANUALS} />);
    await userEvent.click(screen.getByRole("button", { name: "Guides" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText("User guides")).not.toBeInTheDocument();
  });

  it("opens a single manual straight away", async () => {
    render(<GuidesMenu label="Sign in guide" manuals={[signInManual]} />);
    await userEvent.click(screen.getByRole("button", { name: "Sign in guide" }));
    expect(screen.getByRole("dialog", { name: signInManual.title })).toBeInTheDocument();
  });
});

describe.each([...SHOP_MANUALS, ...SUPER_MANUALS].map((m) => [m.id, m] as const))("%s manual", (_id, manual) => {
  it("numbers its steps in order, describes every picture and links nowhere", async () => {
    render(<GuidesMenu label="Guide" manuals={[manual]} />);
    await userEvent.click(screen.getByRole("button", { name: "Guide" }));
    const dialog = screen.getByRole("dialog");
    const numbers = within(dialog).getAllByRole("heading", { level: 3 }).map((h) => h.textContent?.match(/^(\d+)\. /)?.[1]).filter(Boolean);
    const steps = manual.sections.reduce((sum, s) => sum + s.items.length, 0);
    expect(numbers).toEqual(Array.from({ length: steps }, (_, i) => String(i + 1)));

    const images = within(dialog).getAllByRole("img");
    expect(images).toHaveLength(manual.sections.length * 4);
    for (const img of images) {
      expect(img.getAttribute("alt")?.length).toBeGreaterThan(20);
      const file = decodeURIComponent(img.getAttribute("src") as string).match(/\/images\/manuals\/[\w-]+\.webp/)?.[0];
      expect(file && existsSync(join(process.cwd(), "public", file))).toBe(true);
    }
    expect(within(dialog).queryAllByRole("link")).toEqual([]);
  });
});
