import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InquiryQueueView } from "./InquiryQueueView";
import type { TenantInquiry } from "@/lib/crm";

const replaceMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

const convertMock = vi.fn();
const updateStatusMock = vi.fn();
vi.mock("@/lib/crm-actions", () => ({
  convertInquiryToCustomerAction: (...args: unknown[]) => convertMock(...args),
  updateInquiryStatusAction: (...args: unknown[]) => updateStatusMock(...args),
}));

const SAMPLE_INQ: TenantInquiry = {
  id: 15,
  business_id: 2,
  full_name: "Paolo Mendoza",
  phone: "0917 300 4000",
  email: "paolo@example.ph",
  address_line: "88 Paseo de Roxas",
  barangay: "Bel-Air",
  city: "Makati",
  service_type: "cleaning",
  preferred_date: "2026-12-10",
  message: "Need general cleaning for 2 split units",
  status: "new",
  converted_customer_id: null,
  converted_at: null,
  consent_given: true,
  consent_version: "RA10173-2026-01",
  consent_at: "2026-11-30T09:00:00+08:00",
  source: "web",
  created_at: "2026-11-30T09:00:00+08:00",
};

describe("InquiryQueueView", () => {
  it("renders inquiry details, RA 10173 badge, and converts lead to customer in 1 click", async () => {
    const user = userEvent.setup();
    convertMock.mockResolvedValue({
      ok: true,
      inquiry: { ...SAMPLE_INQ, status: "converted", converted_customer_id: 42 },
      customer: { id: 42, customer_code: "CUST-0042", full_name: "Paolo Mendoza" },
      error: null,
    });

    render(
      <InquiryQueueView
        slug="cool-air"
        basePath="/sites/cool-air/admin/inquiries"
        customersUrl="/sites/cool-air/admin/customers"
        inquiries={[SAMPLE_INQ]}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        error={null}
        filters={{}}
        timeZone="Asia/Manila"
      />,
    );

    expect(screen.getByText("Paolo Mendoza")).toBeInTheDocument();
    expect(screen.getByText(/RA 10173 Opt-In/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Convert to Customer/i }));
    expect(convertMock).toHaveBeenCalledWith("cool-air", 15);
    expect(await screen.findByRole("status")).toHaveTextContent(/CUST-0042/);
  });
});
