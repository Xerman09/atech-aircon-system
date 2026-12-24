import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { BankAccount } from "@/lib/bank-accounts";
import { BankAccountsView } from "./BankAccountsView";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const save = vi.fn();
const remove = vi.fn();
vi.mock("@/lib/bank-account-actions", () => ({
  saveBankAccountAction: (...args: unknown[]) => save(...args),
  deleteBankAccountAction: (...args: unknown[]) => remove(...args),
}));

const BDO: BankAccount = {
  id: 7,
  business_id: 2,
  bank_name: "BDO",
  account_name: "Cool Air Services",
  account_type: "checking",
  account_last4: "0123",
  notes: null,
  is_active: true,
  created_at: null,
  updated_at: null,
};

const OK = { ok: true, error: null, fieldErrors: {} };

function renderView(props: Partial<React.ComponentProps<typeof BankAccountsView>> = {}) {
  render(<BankAccountsView slug="cool-air" canManage accounts={[BDO]} error={null} {...props} />);
}

describe("BankAccountsView", () => {
  beforeAll(() => {
    // jsdom does not implement modal dialogs.
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close() {
      this.open = false;
    };
  });
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("adds an account from the empty state, keeping leading zeros in the last 4 digits", async () => {
    const user = userEvent.setup();
    save.mockResolvedValue(OK);
    renderView({ accounts: [] });

    await user.click(screen.getByRole("button", { name: "Add bank account" }));
    const dialog = screen.getByRole("dialog", { name: "Add bank account" });
    await user.type(within(dialog).getByLabelText(/Bank or e-wallet/), "GCash");
    await user.type(within(dialog).getByLabelText(/Account name/), "Cool Air Services");
    await user.click(within(dialog).getByRole("button", { name: /Account type/ }));
    await user.click(within(dialog).getByRole("option", { name: "E-wallet" }));
    await user.type(within(dialog).getByLabelText(/Last 4 digits/), "0042");
    await user.click(within(dialog).getByRole("button", { name: "Save account" }));

    expect(save).toHaveBeenCalledWith("cool-air", null, {
      bank_name: "GCash",
      account_name: "Cool Air Services",
      account_type: "e_wallet",
      account_last4: "0042",
      notes: null,
      is_active: true,
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Added GCash ending 0042.");
    expect(refresh).toHaveBeenCalled();
  });

  it("deactivates an account, and keeps the form open with the error when saving fails", async () => {
    const user = userEvent.setup();
    save.mockResolvedValueOnce({
      ok: false,
      error: "Please check the form.",
      fieldErrors: { account_last4: "This bank account is already registered." },
    });
    save.mockResolvedValueOnce(OK);
    renderView();

    await user.click(screen.getByRole("button", { name: "Edit BDO ending 0123" }));
    await user.click(screen.getByRole("checkbox", { name: /Active/ }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("This bank account is already registered.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Last 4 digits/)).toBeInvalid();

    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(save).toHaveBeenLastCalledWith("cool-air", 7, expect.objectContaining({ is_active: false, account_type: "checking" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks before removing an account", async () => {
    const user = userEvent.setup();
    remove.mockResolvedValue(OK);
    renderView();

    await user.click(screen.getByRole("button", { name: "Remove BDO ending 0123" }));
    expect(remove).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Remove account" }));
    expect(remove).toHaveBeenCalledWith("cool-air", 7);
    expect(screen.getByRole("status")).toHaveTextContent("Removed BDO ending 0123.");
  });

  it("shows staff the accounts without any way to change them", () => {
    renderView({ canManage: false });
    expect(screen.getByText("Cool Air Services")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("offers a retry, not the empty state, when loading fails", async () => {
    const user = userEvent.setup();
    renderView({ accounts: [], error: "Unable to reach the server right now." });
    expect(screen.queryByText("No bank accounts yet")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refresh).toHaveBeenCalled();
  });
});
