import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SuperAdminAuditLogsView } from "./SuperAdminAuditLogsView";

const replaceMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

describe("SuperAdminAuditLogsView", () => {
  it("renders audit log entries, timestamps, and filter controls", () => {
    render(
      <SuperAdminAuditLogsView
        items={[
          {
            id: 99,
            action: "super_admin.plan.updated",
            entity_type: "plan_definition",
            entity_id: 2,
            business_id: null,
            business_name: null,
            business_slug: null,
            actor_name: "ATech Root",
            actor_email: "root@atech.ph",
            ip_address: "127.0.0.1",
            request_id: "req-abc-123",
            created_at: "2026-12-01T14:00:00+08:00",
          },
        ]}
        meta={{
          page: 1,
          per_page: 25,
          total: 1,
          total_pages: 1,
          actions: ["super_admin.plan.updated"],
        }}
        error={null}
        filters={{}}
        timeZone="Asia/Manila"
      />,
    );

    expect(screen.getAllByText("super_admin.plan.updated").length).toBeGreaterThan(0);
    expect(screen.getAllByText("ATech Root").length).toBeGreaterThan(0);
    expect(screen.getByText(/plan_definition #2/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Search audit events/i)).toBeInTheDocument();
  });
});
