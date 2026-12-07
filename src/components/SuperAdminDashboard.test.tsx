import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SuperAdminDashboard } from "./SuperAdminDashboard";
import type { PlatformMetrics, SuperAdminBusiness } from "@/lib/super-admin";

const replaceMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

const updateStatusMock = vi.fn();
const updateSubscriptionMock = vi.fn();

vi.mock("@/lib/super-admin-actions", () => ({
  updateBusinessStatusAction: (...args: unknown[]) => updateStatusMock(...args),
  updateBusinessSubscriptionAction: (...args: unknown[]) => updateSubscriptionMock(...args),
}));

const METRICS: PlatformMetrics = {
  businesses: { total: 4, pending: 1, active: 2, suspended: 1, closed: 0 },
  subscriptions: { trialing: 1, active: 2, past_due: 1, cancelled: 0, expired: 0 },
  plans: { free: 1, starter: 1, pro: 2, enterprise: 0 },
  users: { total: 9, business_admins: 4, staff: 5 },
  recent_registrations_30d: 2,
};

const SAMPLE_BIZ: SuperAdminBusiness = {
  id: 10,
  slug: "north-cool",
  name: "North Cool Services",
  status: "pending",
  subscription_plan: "free",
  subscription_status: "trialing",
  subscription_expires_at: null,
  email: "info@northcool.ph",
  phone: "09171112222",
  barangay: "Poblacion",
  city: "Makati",
  province: "Metro Manila",
  timezone: "Asia/Manila",
  currency: "PHP",
  approved_at: null,
  suspended_at: null,
  suspension_reason: null,
  created_at: "2026-11-30T08:00:00+08:00",
  user_count: 1,
  owner_name: "Carlo Reyes",
  owner_email: "carlo@northcool.ph",
};

describe("SuperAdminDashboard", () => {
  it("renders KPI metrics, business rows, and approves a pending business", async () => {
    const user = userEvent.setup();
    updateStatusMock.mockResolvedValue({
      ok: true,
      business: { ...SAMPLE_BIZ, status: "active" },
      error: null,
    });

    render(
      <SuperAdminDashboard
        metrics={METRICS}
        metricsError={null}
        businesses={[SAMPLE_BIZ]}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        businessesError={null}
        filters={{}}
        timeZone="Asia/Manila"
      />,
    );

    expect(screen.getByText("Total Businesses")).toBeInTheDocument();
    expect(screen.getAllByText("North Cool Services").length).toBeGreaterThan(0);

    const approveButtons = screen.getAllByRole("button", { name: /^Approve$/i });
    await user.click(approveButtons[0]);

    expect(updateStatusMock).toHaveBeenCalledWith({ businessId: 10, status: "active" });
    expect(await screen.findByRole("status")).toHaveTextContent(/North Cool Services is now active/i);
  });

  it("opens suspend modal, submits reason, and opens subscription modal", async () => {
    const user = userEvent.setup();
    updateStatusMock.mockResolvedValue({
      ok: true,
      business: { ...SAMPLE_BIZ, status: "suspended", suspension_reason: "Past due" },
      error: null,
    });
    updateSubscriptionMock.mockResolvedValue({
      ok: true,
      business: { ...SAMPLE_BIZ, subscription_plan: "pro", subscription_status: "active" },
      error: null,
    });

    render(
      <SuperAdminDashboard
        metrics={METRICS}
        metricsError={null}
        businesses={[SAMPLE_BIZ]}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1 }}
        businessesError={null}
        filters={{}}
        timeZone="Asia/Manila"
      />,
    );

    await user.click(screen.getAllByRole("button", { name: /^Suspend$/i })[0]);
    expect(screen.getByRole("dialog")).toHaveTextContent(/Suspend North Cool Services/i);

    await user.type(screen.getByLabelText(/Suspension reason/i), "Past due");
    await user.click(screen.getByRole("button", { name: /Confirm suspend/i }));

    expect(updateStatusMock).toHaveBeenCalledWith({
      businessId: 10,
      status: "suspended",
      reason: "Past due",
    });

    await user.click(screen.getAllByRole("button", { name: /^Plan$/i })[0]);
    expect(screen.getByRole("dialog")).toHaveTextContent(/Subscription Management/i);
    await user.click(screen.getByRole("button", { name: /Save subscription/i }));
    expect(updateSubscriptionMock).toHaveBeenCalled();

    await user.click(screen.getAllByRole("button", { name: /Inspect North Cool Services/i })[0]);
    expect(screen.getByRole("dialog")).toHaveTextContent(/Business Profile/i);
    expect(screen.getByRole("dialog")).toHaveTextContent("carlo@northcool.ph");
    await user.click(screen.getByRole("button", { name: /Close details modal/i }));
  });

  it("shows empty and error states with clear actions", () => {
    render(
      <SuperAdminDashboard
        metrics={null}
        metricsError="Metrics service unavailable."
        businesses={[]}
        meta={{ page: 1, per_page: 20, total: 0, total_pages: 1 }}
        businessesError={null}
        filters={{ status: "suspended" }}
        timeZone="Asia/Manila"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Metrics service unavailable.");
    expect(screen.getByText(/No businesses match these filters/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Clear filters/i })).toBeInTheDocument();
  });
});
