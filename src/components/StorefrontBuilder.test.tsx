import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_STOREFRONT_LAYOUT, type StorefrontBlock } from "@/lib/storefront-blocks";
import { StorefrontBuilder } from "./StorefrontBuilder";

function BuilderHarness({ enabled = true, onSave = vi.fn() }: { enabled?: boolean; onSave?: () => void }) {
  const [blocks, setBlocks] = useState<StorefrontBlock[]>(DEFAULT_STOREFRONT_LAYOUT);
  return (
    <StorefrontBuilder
      enabled={enabled}
      blocks={blocks}
      onChange={setBlocks}
      onReset={() => setBlocks(DEFAULT_STOREFRONT_LAYOUT)}
      onSave={onSave}
      saving={false}
      businessName="Frostline Aircon"
      tagline="Trusted Pasig HVAC specialists"
      primaryColor="#0F294A"
      accentColor="#0284C7"
      ratesCount={3}
      catalogCount={2}
      coverageCount={4}
      storefrontUrl="/sites/frostline-pasig"
    />
  );
}

describe("StorefrontBuilder", () => {
  it("shows the Studio & Enterprise upgrade gate when storefront_builder is disabled", () => {
    render(<BuilderHarness enabled={false} />);
    expect(screen.getByText(/Studio & Enterprise Tier/i)).toBeInTheDocument();
    expect(screen.getByText(/Current Default Section Order/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Publish Layout/i })).not.toBeInTheDocument();
  });

  it("adds custom blocks, reorders blocks, toggles visibility, edits block text, and publishes", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<BuilderHarness enabled={true} onSave={onSave} />);

    // Add a Promo Banner custom block
    await user.click(screen.getByRole("button", { name: /Promo Banner/i }));
    const canvas = screen.getByRole("list", { name: "Storefront page blocks" });
    expect(within(canvas).getAllByRole("listitem")).toHaveLength(7);

    // Edit the selected Promo Banner heading directly inline inside the live visual preview
    const inlineHeading = screen.getByLabelText("Inline edit Promo Banner heading");
    await user.clear(inlineHeading);
    await user.type(inlineHeading, "Rainy Season Cleaning Discount");
    expect(within(canvas).getByText("Rainy Season Cleaning Discount")).toBeInTheDocument();

    // Also test inline "+ Add block below" inserter directly inside the live preview
    await user.click(screen.getByRole("button", { name: "Add block below Promo Banner" }));
    await user.click(within(screen.getByLabelText("Live storefront output preview")).getByRole("button", { name: "FAQ Accordion" }));
    expect(within(canvas).getAllByRole("listitem")).toHaveLength(8);

    // Switch preview viewport to Mobile and toggle Full Preview mode
    await user.click(screen.getByRole("button", { name: "Mobile" }));
    expect(screen.getByText(/Visual Editor · Click any text to edit or drag sections · Mobile/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Full Preview" }));
    expect(screen.queryByRole("list", { name: "Storefront page blocks" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Editor + Preview" }));

    // Move Core Services up above Hero Banner
    const updatedCanvas = screen.getByRole("list", { name: "Storefront page blocks" });
    await user.click(within(updatedCanvas).getByRole("button", { name: "Move Core Services up" }));
    const itemsAfterMove = within(updatedCanvas).getAllByRole("listitem");
    expect(itemsAfterMove[0]).toHaveTextContent("Core Services");
    expect(itemsAfterMove[1]).toHaveTextContent("Hero Banner");

    // Hide AC Unit Catalog
    await user.click(within(updatedCanvas).getByRole("button", { name: "Hide AC Unit Catalog" }));
    expect(within(updatedCanvas).getByText("Hidden")).toBeInTheDocument();

    // Publish
    await user.click(screen.getByRole("button", { name: /Publish Layout/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});
