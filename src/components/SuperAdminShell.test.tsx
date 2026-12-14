import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SuperAdminShell } from "./SuperAdminShell";

let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  usePathname: () => "/super-admin",
  useSearchParams: () => mockSearchParams,
}));

vi.mock("@/lib/auth-actions", () => ({
  logoutAction: vi.fn(),
}));

describe("SuperAdminShell", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
  });

  it("renders sidebar navigation, pending approval badge, top bar context, and user card", () => {
    render(
      <SuperAdminShell
        userName="ATech Platform Admin"
        userEmail="super@atech.ph"
        timeZone="Asia/Manila"
        pendingCount={4}
        marketingUrl="http://localhost:3000"
      >
        <div>Inner dashboard</div>
      </SuperAdminShell>,
    );

    expect(screen.getByRole("link", { name: /^Overview$/i })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Registered Businesses/i })).toHaveAttribute(
      "href",
      "/super-admin/businesses",
    );
    expect(screen.getByRole("link", { name: /^Subscriptions$/i })).toHaveAttribute(
      "href",
      "/super-admin/subscriptions",
    );
    expect(screen.getByRole("link", { name: /Revenue & Unpaid/i })).toHaveAttribute(
      "href",
      "/super-admin/revenue",
    );
    expect(screen.getByRole("link", { name: /Plans & Modules/i })).toHaveAttribute(
      "href",
      "/super-admin/plans",
    );
    expect(screen.getByRole("link", { name: /Activity Log/i })).toHaveAttribute(
      "href",
      "/super-admin/audit-logs",
    );
    expect(screen.getByRole("link", { name: /System Health/i })).toHaveAttribute(
      "href",
      "/super-admin/settings",
    );
    const pendingLink = screen.getByRole("link", { name: /Pending Approvals/i });
    expect(pendingLink).toHaveAttribute("href", "/super-admin/businesses?status=pending");
    expect(pendingLink).toHaveTextContent("4");
    expect(screen.getByText("Plans & Modules")).toBeInTheDocument();
    expect(screen.getByText("Activity Log")).toBeInTheDocument();
    expect(screen.getByText("System Health")).toBeInTheDocument();
    expect(screen.getAllByText("ATech Platform Admin").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/^Manila time/)).toBeInTheDocument();
    expect(screen.getAllByText("Platform administrator").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("super_admin")).not.toBeInTheDocument();
    expect(screen.getByText("Inner dashboard")).toBeInTheDocument();
  });

  it("highlights active filter nav item and opens/closes mobile drawer", async () => {
    const user = userEvent.setup();
    mockSearchParams = new URLSearchParams("status=pending");

    render(
      <SuperAdminShell
        userName="Admin"
        userEmail="admin@atech.ph"
        timeZone="Asia/Manila"
        pendingCount={2}
        marketingUrl="http://localhost:3000"
      >
        <div>Content</div>
      </SuperAdminShell>,
    );

    expect(screen.getByRole("link", { name: /Pending Approvals/i })).toHaveAttribute("aria-current", "page");

    await user.click(screen.getByRole("button", { name: /Open navigation menu/i }));
    expect(screen.getByRole("dialog", { name: /Super Admin Navigation Drawer/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Close navigation menu/i }));
    expect(screen.queryByRole("dialog", { name: /Super Admin Navigation Drawer/i })).not.toBeInTheDocument();
  });
});
