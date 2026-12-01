import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrandMark, BrandMarkIcon } from "./BrandMark";

describe("BrandMark", () => {
  it("renders the SVG brand emblem and label", () => {
    const { container } = render(<BrandMark label="ATech Super Admin" />);
    expect(screen.getByText("ATech Super Admin")).toBeInTheDocument();
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("viewBox", "0 0 64 64");
  });

  it("renders standalone icon emblem", () => {
    const { container } = render(<BrandMarkIcon className="size-10" />);
    expect(container.querySelector("svg")).toHaveClass("size-10");
  });
});
