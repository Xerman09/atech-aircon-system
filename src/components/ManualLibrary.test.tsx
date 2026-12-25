import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ManualLibrary } from "./ManualLibrary";
import { MANUAL_GROUPS, SHOP_MANUALS } from "./shop-manuals";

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

describe("manual library", () => {
  it("lists every manual by topic and marks the unwritten ones", () => {
    render(<ManualLibrary />);
    for (const { heading, entries } of MANUAL_GROUPS) expect(within(screen.getByRole("region", { name: heading })).getAllByRole("listitem")).toHaveLength(entries.length);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(SHOP_MANUALS.map((m) => m.label));
    expect(screen.getAllByText("Coming soon")).toHaveLength(MANUAL_GROUPS.flatMap((g) => g.entries).length - SHOP_MANUALS.length);
  });

  it("opens a manual in place and closes it again", async () => {
    render(<ManualLibrary />);
    await userEvent.click(screen.getByRole("button", { name: SHOP_MANUALS[0].label }));
    const dialog = screen.getByRole("dialog", { name: SHOP_MANUALS[0].title });
    await userEvent.click(within(dialog).getByRole("button", { name: "Close guide" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
