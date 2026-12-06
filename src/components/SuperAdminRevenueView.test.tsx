import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SuperAdminRevenueView } from "./SuperAdminRevenueView";
import type { PlanDefinition, SubscriptionBillingData, SuperAdminBusiness } from "@/lib/super-admin";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/lib/super-admin-actions", () => ({
  createSubscriptionInvoiceAction: vi.fn(async () => ({ ok: true, invoice: null, error: null })),
  postSubscriptionPaymentAction: vi.fn(async () => ({ ok: true, payment: null, invoice_status: "paid", balance_due: 0, error: null })),
}));

const sampleData: SubscriptionBillingData = {
  summary: {
    collected_revenue: 1999,
    payment_count: 1,
    billed_in_period: 3998,
    total_unpaid_balance: 1999,
    overdue_balance: 1999,
    unpaid_business_count: 1,
    open_invoice_count: 1,
    monthly_recurring_run_rate: 1999,
  },
  unpaid_customers: [
    {
      business_id: 2,
      business_name: "Arctic Cooling Pros",
      business_slug: "arctic-cooling",
      business_status: "active",
      subscription_plan: "pro",
      subscription_status: "past_due",
      phone: "09171234567",
      owner_name: "Ana Santos",
      owner_email: "ana@arctic.ph",
      open_invoice_count: 1,
      overdue_invoice_count: 1,
      total_billed: 1999,
      total_paid: 0,
      total_balance_due: 1999,
      overdue_balance: 1999,
      oldest_due_date: "2026-10-15",
      max_days_overdue: 48,
    },
  ],
  monthly_logs: [
    {
      month: "2026-12",
      collected_profit: 1999,
      payment_count: 1,
      paying_businesses: 1,
    },
  ],
  invoices: [
    {
      id: 10,
      business_id: 2,
      business_name: "Arctic Cooling Pros",
      business_slug: "arctic-cooling",
      invoice_number: "SUB-00010",
      plan_key: "pro",
      billing_period_start: "2026-10-01",
      billing_period_end: "2026-10-31",
      issue_date: "2026-10-01",
      due_date: "2026-10-15",
      amount_due: 1999,
      amount_paid: 0,
      balance_due: 1999,
      status: "overdue",
      days_overdue: 48,
      notes: "October renewal",
      created_at: "2026-10-01T10:00:00+08:00",
    },
  ],
  payments: [
    {
      id: 7,
      subscription_invoice_id: 9,
      invoice_number: "SUB-00009",
      plan_key: "pro",
      business_id: 1,
      business_name: "Manila Frost Services",
      business_slug: "manila-frost",
      payment_date: "2026-12-01",
      amount: 1999,
      method: "gcash",
      reference_number: "GC-99881",
      or_number: "OR-104",
      notes: "Paid on time",
      created_at: "2026-12-01T11:00:00+08:00",
    },
  ],
};

const sampleBusinesses: SuperAdminBusiness[] = [
  {
    id: 2,
    slug: "arctic-cooling",
    name: "Arctic Cooling Pros",
    status: "active",
    subscription_plan: "pro",
    subscription_status: "past_due",
    subscription_expires_at: null,
    email: "ops@arctic.ph",
    phone: "09171234567",
    barangay: "Bel-Air",
    city: "Makati City",
    province: "Metro Manila",
    timezone: "Asia/Manila",
    currency: "PHP",
    approved_at: "2026-09-01T09:05:00+08:00",
    suspended_at: null,
    suspension_reason: null,
    owner_name: "Ana Santos",
    owner_email: "ana@arctic.ph",
    user_count: 3,
    created_at: "2026-09-01T09:00:00+08:00",
  },
];

const samplePlans: PlanDefinition[] = [
  {
    plan_key: "pro",
    name: "Pro",
    tagline: "Multi-tech plan",
    monthly_price_php: 1999,
    max_users: 15,
    allow_custom_branding: true,
    allow_subdomain: true,
    modules: {},
    enabled_modules: [],
    sort_order: 3,
    business_count: 1,
    updated_at: null,
  },
];

describe("SuperAdminRevenueView", () => {
  it("renders profit KPIs, unpaid customer ranking, invoices, and payment profit logs across tabs", () => {
    render(
      <SuperAdminRevenueView
        data={sampleData}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1, as_of: "2026-12-02" }}
        error={null}
        filters={{}}
        businesses={sampleBusinesses}
        plans={samplePlans}
        timeZone="Asia/Manila"
      />,
    );

    expect(screen.getByText("Subscription Profit Collected")).toBeTruthy();
    expect(screen.getAllByText("Arctic Cooling Pros").length).toBeGreaterThan(0);
    expect(screen.getByText("48 days overdue")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: /Subscription Bills/i }));
    expect(screen.getAllByText("SUB-00010").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /Record Payment/i }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("tab", { name: /Payment Profit Logs/i }));
    expect(screen.getAllByText("Manila Frost Services").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/GC-99881/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("tab", { name: /Monthly Profit/i }));
    expect(screen.getByText("December 2026")).toBeTruthy();
  });

  it("opens the Issue Subscription Bill modal when CTA is clicked", () => {
    render(
      <SuperAdminRevenueView
        data={sampleData}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1, as_of: "2026-12-02" }}
        error={null}
        filters={{}}
        businesses={sampleBusinesses}
        plans={samplePlans}
        timeZone="Asia/Manila"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Issue Subscription Bill/i }));
    expect(screen.getByRole("dialog", { name: /Issue Subscription Bill/i })).toBeTruthy();
  });

  it("shows the Due Soon tab with its count and opens the coming-due list", () => {
    render(
      <SuperAdminRevenueView
        data={sampleData}
        meta={{ page: 1, per_page: 20, total: 1, total_pages: 1, as_of: "2026-12-02" }}
        error={null}
        filters={{}}
        businesses={sampleBusinesses}
        plans={samplePlans}
        timeZone="Asia/Manila"
        dueSoon={{
          data: {
            items: [],
            summary: { invoice_count: 0, total_balance_due: 0, not_reminded_today: 0, missing_email_count: 0 },
            days: 7,
            as_of: "2026-12-02",
            until: "2026-12-09",
            mail_driver: "smtp",
          },
          error: null,
        }}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: /Due Soon \(0\)/ }));
    expect(screen.getByRole("heading", { name: "Subscriptions Coming Due" })).toBeTruthy();
    expect(screen.getByText("No subscription bills due in the next 7 days")).toBeTruthy();
  });
});
