import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getInitials, ProfileMenu } from "./ProfileMenu";

const logoutActionMock = vi.fn();

vi.mock("@/lib/auth-actions", () => ({
  logoutAction: (...args: unknown[]) => logoutActionMock(...args),
}));

describe("ProfileMenu", () => {
  beforeEach(() => {
    logoutActionMock.mockReset();
    document.documentElement.classList.remove("dark");
    localStorage.clear();
  });

  it("opens the dropdown with user details and action buttons, and closes on Escape or outside click", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <button type="button">Outside</button>
        <ProfileMenu
          userName="Erman Ace Cerujano"
          userEmail="erman@atech.test"
          roleLabel="Business admin"
          loginUrl="/admin/login"
          items={[
            { label: "Dashboard", href: "/admin", icon: "dashboard" },
            { label: "Storefront settings", href: "/admin/settings", icon: "settings" },
            { label: "View booking page", href: "/", icon: "external", external: true },
          ]}
        />
      </div>,
    );

    const trigger = screen.getByRole("button", { name: "Profile menu for Erman Ace Cerujano" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveTextContent("EC");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const menu = screen.getByRole("menu", { name: "Profile options" });
    expect(within(menu).getByText("erman@atech.test")).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Dashboard" })).toHaveAttribute("href", "/admin");
    expect(within(menu).getByRole("menuitem", { name: "Storefront settings" })).toHaveAttribute("href", "/admin/settings");
    expect(within(menu).getByRole("menuitem", { name: "View booking page" })).toHaveAttribute("target", "_blank");
    expect(within(menu).getByRole("menuitem", { name: "Switch to dark theme" })).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Sign out" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("toggles theme and triggers sign out from the dropdown", async () => {
    const user = userEvent.setup();
    render(
      <ProfileMenu
        userName="Maria Santos"
        userEmail="maria@coolbreeze.test"
        roleLabel="Staff"
        loginUrl="/sites/cool-breeze/admin/login"
        items={[{ label: "Dashboard", href: "/sites/cool-breeze/admin", icon: "dashboard" }]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Profile menu for Maria Santos" }));
    await user.click(screen.getByRole("menuitem", { name: "Switch to dark theme" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("atech-theme")).toBe("dark");
    expect(screen.getByRole("menuitem", { name: "Switch to light theme" })).toBeInTheDocument();

    await user.click(screen.getByRole("menuitem", { name: "Sign out" }));
    expect(logoutActionMock).toHaveBeenCalledWith("/sites/cool-breeze/admin/login");
  });
});

describe("getInitials", () => {
  it("extracts initials for full names, single names, and empty input", () => {
    expect(getInitials("Erman Ace Morales Cerujano")).toBe("EC");
    expect(getInitials("Admin")).toBe("AD");
    expect(getInitials("   ")).toBe("");
  });
});
