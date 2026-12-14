import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ImageUploadPreview } from "./ImageUploadPreview";

describe("ImageUploadPreview", () => {
  it("renders selected image thumbnail previews and allows removing a file", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const file = new File(["fake-image"], "damaged-wire.png", { type: "image/png" });

    render(
      <ImageUploadPreview
        label="Inspection Photos"
        files={[file]}
        multiple
        onChange={onChange}
      />,
    );

    expect(screen.getByText("damaged-wire.png")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Remove damaged-wire\.png/i }));
    expect(onChange).toHaveBeenCalledWith([]);
  });
});
