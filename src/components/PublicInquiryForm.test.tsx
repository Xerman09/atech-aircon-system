import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PublicInquiryForm } from "./PublicInquiryForm";
import { STOREFRONT_SELECT_EVENT } from "./StorefrontActionLink";

const submitMock = vi.fn();
vi.mock("@/lib/inquiry-actions", () => ({
  submitPublicInquiryAction: (...args: unknown[]) => submitMock(...args),
}));

describe("PublicInquiryForm", () => {
  it("keeps RA 10173 consent unchecked by default and blocks submission until checked", async () => {
    const user = userEvent.setup();
    render(<PublicInquiryForm slug="breeze-ph" businessName="Breeze PH" timeZone="Asia/Manila" />);

    const consent = screen.getByRole("checkbox", { name: /Data Privacy Consent/i });
    expect(consent).not.toBeChecked();

    await user.type(screen.getByLabelText(/Full Name/i), "Ana Santos");
    await user.type(screen.getByLabelText(/Mobile \/ Phone Number/i), "09171234567");
    await user.click(screen.getByRole("button", { name: /Submit inquiry/i }));

    expect(submitMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/review the highlighted fields/i);
    expect(screen.getByText(/RA 10173/i, { selector: "p span" })).toBeInTheDocument();
  });

  it("opens the booking guide in place and keeps what was typed", async () => {
    const user = userEvent.setup();
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    render(<PublicInquiryForm slug="breeze-ph" businessName="Breeze PH" timeZone="Asia/Manila" />);
    await user.type(screen.getByLabelText(/Full Name/i), "Ana Santos");
    await user.click(screen.getByRole("button", { name: "How to book" }));

    expect(screen.getByRole("dialog", { name: "How to book an aircon service" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue("Ana Santos");
    expect(submitMock).not.toHaveBeenCalled();
  });

  it("submits valid inquiry with consent and displays reference number", async () => {
    const user = userEvent.setup();
    submitMock.mockResolvedValue({
      ok: true,
      inquiry: {
        id: 42,
        business_slug: "breeze-ph",
        service_type: "cleaning",
        preferred_date: "2026-12-15",
        status: "new",
        created_at: "2026-11-30T13:00:00+08:00",
      },
      error: null,
      fieldErrors: {},
    });

    render(<PublicInquiryForm slug="breeze-ph" businessName="Breeze PH" timeZone="Asia/Manila" />);

    await user.type(screen.getByLabelText(/Full Name/i), "Ana Santos");
    await user.type(screen.getByLabelText(/Mobile \/ Phone Number/i), "09171234567");
    await user.click(screen.getByRole("checkbox", { name: /Data Privacy Consent/i }));
    await user.click(screen.getByRole("button", { name: /Submit inquiry/i }));

    expect(submitMock).toHaveBeenCalledTimes(1);
    const [slug, payload] = submitMock.mock.calls[0];
    expect(slug).toBe("breeze-ph");
    expect(payload.consent_given).toBe(true);
    expect(payload.service_type).toBe("cleaning");

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("INQ-42");
    expect(status).toHaveTextContent("Dec 15, 2026");
  });

  it("preselects service and populates empty notes when storefront-select event fires", async () => {
    render(<PublicInquiryForm slug="breeze-ph" businessName="Breeze PH" timeZone="Asia/Manila" />);

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent(STOREFRONT_SELECT_EVENT, {
          detail: {
            serviceCode: "unit_purchase",
            note: "Unit inquiry: Daikin D-Smart 1.5HP",
          },
        }),
      );
    });

    expect(screen.getByText("Aircon Unit Purchase")).toBeInTheDocument();
    expect(screen.getByLabelText(/Unit Details or Notes/i)).toHaveValue(
      "Unit inquiry: Daikin D-Smart 1.5HP",
    );
  });
});
