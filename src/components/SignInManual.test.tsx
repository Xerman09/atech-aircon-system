import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { SignInManual } from "./SignInManual";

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

async function openManual() {
  render(<SignInManual />);
  await userEvent.click(screen.getByRole("button", { name: "Sign in guide" }));
  return screen.getByRole("dialog", { name: "How to sign in, sign out and change the theme" });
}

describe("sign in manual", () => {
  it("opens in place, and leaves nothing on the page once closed", async () => {
    const dialog = await openManual();
    await userEvent.click(within(dialog).getByRole("button", { name: "Close guide" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(/Remember me/)).not.toBeInTheDocument();
  });

  it("explains every number from 1 to 8 in order", async () => {
    const headings = within(await openManual()).getAllByRole("heading", { level: 3 }).map((h) => h.textContent ?? "");
    expect(headings.map((h) => h.match(/^(\d+)\. /)?.[1]).filter(Boolean)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
  });

  it("has a described desktop and phone picture for each part, and no links away", async () => {
    const dialog = await openManual();
    const images = within(dialog).getAllByRole("img");
    expect(images).toHaveLength(6);
    for (const img of images) {
      expect(img.getAttribute("alt")?.length).toBeGreaterThan(20);
      const file = decodeURIComponent(img.getAttribute("src") as string).match(/\/images\/manuals\/[\w-]+\.webp/)?.[0];
      expect(file && existsSync(join(process.cwd(), "public", file))).toBe(true);
    }
    expect(within(dialog).queryAllByRole("link")).toEqual([]);
  });
});
