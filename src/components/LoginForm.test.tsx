import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoginForm } from "./LoginForm";

describe("LoginForm", () => {
  it("renders accessible inputs, registered banner, and toggles password visibility", async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue({ error: null, fieldErrors: {} });

    render(<LoginForm action={action} submitLabel="Sign in to workspace" showRegisteredBanner />);

    expect(screen.getByRole("status")).toHaveTextContent(/your workspace is ready/i);
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggle = screen.getByRole("button", { name: /show password/i });
    await user.click(toggle);
    expect(passwordInput).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: /hide password/i })).toBeInTheDocument();

    const rememberCheckbox = screen.getByRole("checkbox", { name: /remember me for 30 days/i });
    expect(rememberCheckbox).not.toBeChecked();
    await user.click(rememberCheckbox);
    expect(rememberCheckbox).toBeChecked();
  });

  it("displays server validation and error alert when action returns errors", async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue({
      error: "Invalid email, password or business.",
      fieldErrors: { email: "Enter a valid email address." },
    });

    render(<LoginForm action={action} />);

    await user.type(screen.getByLabelText(/email address/i), "bad");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email, password or business.");
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/email address/i)).toHaveValue("bad");
  });
});
