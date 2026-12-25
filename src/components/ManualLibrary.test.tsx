import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ManualLibrary } from "./ManualLibrary";
import { MANUAL_GROUPS } from "./shop-manuals";
import { SUPER_MANUAL_GROUPS } from "./super-manuals";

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
  it.each([
    ["shop", MANUAL_GROUPS],
    ["super admin", SUPER_MANUAL_GROUPS],
  ])("lists every %s manual by topic and marks the unwritten ones", (_name, groups) => {
    render(<ManualLibrary groups={groups} />);
    const written = groups.flatMap((g) => g.entries).filter((e) => typeof e !== "string");
    for (const { heading, entries } of groups) expect(within(screen.getByRole("region", { name: heading })).getAllByRole("listitem")).toHaveLength(entries.length);
    expect(screen.queryAllByRole("button").map((b) => b.textContent)).toEqual(written.map((m) => m.label));
    expect(screen.queryAllByText("Coming soon")).toHaveLength(groups.flatMap((g) => g.entries).length - written.length);
  });

  it("opens a manual in place and closes it again", async () => {
    const [first] = MANUAL_GROUPS.flatMap((g) => g.entries).filter((e) => typeof e !== "string");
    render(<ManualLibrary />);
    await userEvent.click(screen.getByRole("button", { name: first.label }));
    const dialog = screen.getByRole("dialog", { name: first.title });
    await userEvent.click(within(dialog).getByRole("button", { name: "Close guide" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
