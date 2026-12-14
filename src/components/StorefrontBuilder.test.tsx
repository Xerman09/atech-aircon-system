import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { synthesizeStorefrontLocally } from "@/lib/ai-storefront-generator";
import { DEFAULT_STOREFRONT_LAYOUT, type StorefrontBlock } from "@/lib/storefront-blocks";
import { StorefrontBuilder } from "./StorefrontBuilder";

function BuilderHarness({
  enabled = true,
  aiEnabled = false,
  onSave = vi.fn(),
}: {
  enabled?: boolean;
  aiEnabled?: boolean;
  onSave?: () => void;
}) {
  const [blocks, setBlocks] = useState<StorefrontBlock[]>(DEFAULT_STOREFRONT_LAYOUT);
  const [customCss, setCustomCss] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#0F294A");
  const [accentColor, setAccentColor] = useState("#0284C7");
  return (
    <StorefrontBuilder
      enabled={enabled}
      aiEnabled={aiEnabled}
      onGenerateAi={async (prompt, stylePreset) => ({
        ok: true,
        result: synthesizeStorefrontLocally({
          prompt,
          stylePreset,
          businessName: "Frostline Aircon",
          cityLabel: "Pasig, Metro Manila",
        }),
        error: null,
      })}
      blocks={blocks}
      onChange={setBlocks}
      onReset={() => setBlocks(DEFAULT_STOREFRONT_LAYOUT)}
      onSave={onSave}
      saving={false}
      businessName="Frostline Aircon"
      tagline="Trusted Pasig HVAC specialists"
      phone="0917-555-1234"
      email="hello@frostline.test"
      cityLabel="Pasig, Metro Manila"
      customCss={customCss}
      onCustomCssChange={setCustomCss}
      onApplyDesign={(design) => {
        setPrimaryColor(design.primaryColor);
        setAccentColor(design.accentColor);
      }}
      primaryColor={primaryColor}
      accentColor={accentColor}
      ratesCount={0}
      catalogCount={0}
      coverageCount={0}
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

  it("renders the actual full-fidelity website canvas with direct inline editing, floating controls, layers, and viewports", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<BuilderHarness enabled={true} onSave={onSave} />);

    // Real website photos & utility bar are rendered right on the canvas
    const websiteCanvas = screen.getByLabelText("Live storefront output preview");
    expect(within(websiteCanvas).getAllByText("0917-555-1234").length).toBeGreaterThanOrEqual(1);
    expect(within(websiteCanvas).getByAltText(/Aircon technician servicing a split-type unit/i)).toBeInTheDocument();

    // Add a Promo Banner from Elements sidebar
    await user.click(screen.getByRole("button", { name: /Promo Banner/i }));

    // Edit the Promo Banner heading directly inline on the actual website canvas
    const inlineHeading = screen.getByLabelText("Inline edit Promo Banner heading");
    fireEvent.change(inlineHeading, { target: { value: "Rainy Season Cleaning Discount" } });
    expect(screen.getByLabelText("Heading")).toHaveValue("Rainy Season Cleaning Discount");

    // Use inline "+ Add block below" inserter directly on the website canvas
    await user.click(screen.getByRole("button", { name: "Add block below Promo Banner" }));
    await user.click(within(websiteCanvas).getByRole("button", { name: "FAQ Accordion" }));

    // Switch to Layers tab and verify reordering and hiding
    await user.click(screen.getByRole("tab", { name: /Layers/i }));
    const layers = screen.getByRole("list", { name: "Storefront page blocks" });
    expect(within(layers).getAllByRole("listitem")).toHaveLength(8);
    await user.click(within(layers).getByRole("button", { name: "Hide AC Unit Catalog" }));
    expect(within(layers).getByText("Hidden")).toBeInTheDocument();

    // Switch viewport to Mobile & toggle Clean Preview
    await user.click(screen.getByRole("button", { name: "Mobile" }));
    expect(within(websiteCanvas).getByText(/Mobile View/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clean Preview" }));
    expect(screen.queryByRole("tablist", { name: "Builder sidebar panels" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to Editor" }));

    // Publish
    await user.click(screen.getByRole("button", { name: /Publish Layout/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("supports HTML5 drag-and-drop from the Elements library onto the website canvas and reordering sections", async () => {
    const user = userEvent.setup();
    render(<BuilderHarness enabled={true} />);

    const dataTransfer = {
      data: {} as Record<string, string>,
      effectAllowed: "all",
      dropEffect: "copy",
      setData(type: string, val: string) {
        this.data[type] = val;
      },
      getData(type: string) {
        return this.data[type] ?? "";
      },
    };

    // Drag Promo Banner from Elements onto the bottom drop zone of the website canvas
    const promoPaletteBtn = screen.getByRole("button", { name: /Promo Banner/i });
    const dropZone = screen.getByText(/Drag & drop a block here to place it at the bottom/i);
    fireEvent.dragStart(promoPaletteBtn, { dataTransfer });
    fireEvent.dragOver(dropZone, { dataTransfer });
    fireEvent.drop(dropZone, { dataTransfer });

    // Confirm Promo Banner was inserted on the website canvas
    await user.click(screen.getByRole("tab", { name: /Layers/i }));
    const layers = screen.getByRole("list", { name: "Storefront page blocks" });
    const items = within(layers).getAllByRole("listitem");
    expect(items).toHaveLength(7);
    expect(items[6]).toHaveTextContent("Promo Banner");

    // Drag Core Services (index 1) onto Hero Banner (index 0) in Layers to reorder
    fireEvent.dragStart(items[1], { dataTransfer });
    fireEvent.dragOver(items[0], { dataTransfer });
    fireEvent.drop(items[0], { dataTransfer });
    const reordered = within(layers).getAllByRole("listitem");
    expect(reordered[0]).toHaveTextContent("Core Services");
    expect(reordered[1]).toHaveTextContent("Hero Banner");
  });

  it("lets tenants add a Custom HTML/CSS block, strips unsafe scripts, and edit global CSS and Layout JSON in the Code tab", async () => {
    const user = userEvent.setup();
    render(<BuilderHarness enabled={true} />);

    // Add Custom HTML / CSS block from sidebar
    await user.click(screen.getByRole("button", { name: /Custom HTML \/ CSS/i }));
    const htmlEditor = screen.getByLabelText("HTML Markup");
    fireEvent.change(htmlEditor, {
      target: { value: '<div class="deal"><script>alert(1)</script><p>Holiday Bundle 20% Off</p></div>' },
    });

    const websiteCanvas = screen.getByLabelText("Live storefront output preview");
    expect(within(websiteCanvas).getByText("Holiday Bundle 20% Off")).toBeInTheDocument();
    expect(websiteCanvas.innerHTML).not.toContain("<script>");

    // Switch to Code tab and edit Additional CSS + validate Layout JSON
    await user.click(screen.getByRole("tab", { name: /Code/i }));
    const globalCss = screen.getByLabelText("Additional CSS");
    fireEvent.change(globalCss, { target: { value: ".storefront-canvas h1 { letter-spacing: -0.02em; }" } });
    expect(globalCss).toHaveValue(".storefront-canvas h1 { letter-spacing: -0.02em; }");

    const jsonEditor = screen.getByLabelText("Page Layout JSON");
    fireEvent.change(jsonEditor, { target: { value: "not-valid-json" } });
    await user.click(screen.getByRole("button", { name: "Apply JSON" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Invalid JSON syntax/i);
  });

  it("gates the AI Storefront Builder to Enterprise and generates a full storefront layout when unlocked", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<BuilderHarness enabled={true} aiEnabled={false} />);

    // Studio tier sees Enterprise upgrade gate in the AI tab
    await user.click(screen.getByRole("tab", { name: /^AI$/i }));
    expect(screen.getByText(/Enterprise Tier Exclusive/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Generate Storefront with AI/i })).not.toBeInTheDocument();

    // Enterprise tier unlocks prompt generation + live visual design/color transformation
    rerender(<BuilderHarness enabled={true} aiEnabled={true} />);
    await user.click(screen.getByRole("button", { name: "Summer Promo" }));
    await user.click(screen.getByRole("button", { name: /Generate Storefront with AI/i }));
    const statusBox = screen.getByRole("status");
    expect(statusBox).toHaveTextContent(/Generated a/i);
    expect(statusBox).toHaveTextContent(/#1E3A8A/i);
    expect(statusBox).toHaveTextContent(/#EA580C/i);
    const websiteCanvas = screen.getByLabelText("Live storefront output preview");
    expect(within(websiteCanvas).getByText(/Save 15% on multi-unit aircon servicing/i)).toBeInTheDocument();
  });
});
