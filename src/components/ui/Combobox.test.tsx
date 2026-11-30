import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "./Combobox";

function Harness({ onChange = vi.fn() }: { onChange?: (v: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <Combobox
      label="City"
      allLabel="All cities"
      options={["Makati", "Marikina", "Pasig", "Quezon City"]}
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange(v);
      }}
    />
  );
}

describe("Combobox", () => {
  it("opens with a search input and filters options", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /city/i }));
    const input = screen.getByRole("combobox", { name: /filter city/i });
    expect(input).toHaveFocus();
    await user.type(input, "mar");
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["All cities", "Marikina"]);
  });

  it("selects with the keyboard and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: /city/i });
    await user.click(trigger);
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("Marikina");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveTextContent("Marikina");
  });

  it("closes on Escape without changing the value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: /city/i }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows a no matches message", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /city/i }));
    await user.type(screen.getByRole("combobox"), "zzz");
    expect(screen.getByText(/no matches/i)).toBeInTheDocument();
  });

  it("marks the selected option and can clear back to all", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: /city/i });
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Pasig" }));
    await user.click(trigger);
    expect(screen.getByRole("option", { name: "Pasig" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("option", { name: "All cities" }));
    expect(trigger).toHaveTextContent("All cities");
  });
});
