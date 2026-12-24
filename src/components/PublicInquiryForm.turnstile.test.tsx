import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { PublicInquiryForm } from "./PublicInquiryForm";

const { submitMock, bot } = vi.hoisted(() => ({
  submitMock: vi.fn(),
  bot: { onToken: (() => {}) as (token: string | null) => void, resetKey: 0 },
}));
vi.mock("@/lib/inquiry-actions", () => ({ submitPublicInquiryAction: submitMock }));
vi.mock("@/components/Turnstile", () => ({
  turnstileSiteKey: "site-key",
  Turnstile: (props: { onToken: (token: string | null) => void; resetKey: number }) => {
    Object.assign(bot, props);
    return null;
  },
}));

it("requires the human check, sends its token once, and asks for a new one after a failure", async () => {
  const user = userEvent.setup();
  submitMock.mockResolvedValue({ ok: false, inquiry: null, error: "Security verification failed. Please try again.", fieldErrors: {} });
  render(<PublicInquiryForm slug="breeze-ph" businessName="Breeze PH" timeZone="Asia/Manila" />);
  await user.type(screen.getByLabelText(/Full Name/i), "Ana Santos");
  await user.type(screen.getByLabelText(/Mobile \/ Phone Number/i), "09171234567");
  await user.click(screen.getByRole("checkbox", { name: /Data Privacy Consent/i }));
  const submit = screen.getByRole("button", { name: /Submit inquiry/i });

  await user.click(submit);
  expect(submitMock).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent(/human check/i);

  act(() => bot.onToken("token-1"));
  await user.click(submit);
  expect(submitMock).toHaveBeenCalledTimes(1);
  expect(submitMock.mock.calls[0][1].bot_token).toBe("token-1");
  expect(screen.getByRole("alert")).toHaveTextContent(/verification failed/i);
  expect(bot.resetKey).toBe(1);

  await user.click(submit);
  expect(submitMock).toHaveBeenCalledTimes(1);
});
