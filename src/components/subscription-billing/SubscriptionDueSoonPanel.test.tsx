import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  describeSkipReason,
  parseDueSoonDays,
  remindedToday,
  type DueSoonInvoice,
  type SubscriptionDueSoonData,
} from "@/lib/super-admin/reminders";
import { SubscriptionDueSoonPanel } from "./SubscriptionDueSoonPanel";

const actions = vi.hoisted(() => ({
  sendSubscriptionReminderAction: vi.fn(),
  sendDueSoonRemindersAction: vi.fn(),
}));
vi.mock("@/lib/super-admin-actions", () => actions);

function invoice(overrides: Partial<DueSoonInvoice>): DueSoonInvoice {
  return {
    id: 1,
    business_id: 1,
    business_name: "Polar Air",
    business_slug: "polar-air",
    subscription_status: "active",
    invoice_number: "SUB-00001",
    plan_key: "pro",
    billing_period_start: "2026-12-01",
    billing_period_end: "2026-12-31",
    issue_date: "2026-12-01",
    due_date: "2026-12-08",
    days_until_due: 2,
    amount_due: 1999,
    amount_paid: 0,
    balance_due: 1999,
    status: "open",
    owner_name: "Ana Owner",
    recipient_emails: ["ana@polar.test"],
    reminder_count: 0,
    last_reminded_at: null,
    last_attempt_status: null,
    last_attempt_error: null,
    last_attempt_at: null,
    ...overrides,
  };
}

const items = [
  invoice({ id: 1, days_until_due: 0, due_date: "2026-12-06", invoice_number: "SUB-00001" }),
  invoice({
    id: 2,
    business_name: "Frost Two",
    business_slug: "frost-two",
    invoice_number: "SUB-00002",
    days_until_due: 5,
    due_date: "2026-12-11",
    recipient_emails: ["ben@frost.test"],
    reminder_count: 1,
    last_reminded_at: "2026-12-06T09:15:00+08:00",
    last_attempt_status: "sent",
  }),
  invoice({
    id: 3,
    business_name: "No Contact Cooling",
    business_slug: "no-contact",
    invoice_number: "SUB-00003",
    days_until_due: 1,
    recipient_emails: [],
    owner_name: null,
    last_attempt_status: "failed",
    last_attempt_error: "Could not connect",
    last_attempt_at: "2026-12-05T08:00:00+08:00",
  }),
];

const data: SubscriptionDueSoonData = {
  items,
  summary: { invoice_count: 3, total_balance_due: 5997, not_reminded_today: 2, missing_email_count: 1 },
  days: 7,
  as_of: "2026-12-06",
  until: "2026-12-13",
  mail_driver: "log",
};

function renderPanel(props: Partial<React.ComponentProps<typeof SubscriptionDueSoonPanel>> = {}) {
  const handlers = { onDaysChange: vi.fn(), onFeedback: vi.fn(), onRefresh: vi.fn() };
  render(
    <SubscriptionDueSoonPanel data={data} error={null} days={7} timeZone="Asia/Manila" {...handlers} {...props} />,
  );
  return handlers;
}

// The panel renders a desktop table and mobile cards; scope queries to the table.
const table = () => within(screen.getByRole("table"));

beforeEach(() => {
  actions.sendSubscriptionReminderAction.mockReset();
  actions.sendDueSoonRemindersAction.mockReset();
});

describe("reminder helpers", () => {
  it("accepts only the offered windows", () => {
    expect(parseDueSoonDays("14")).toBe(14);
    expect(parseDueSoonDays("5")).toBe(7);
    expect(parseDueSoonDays(undefined)).toBe(7);
  });

  it("detects a reminder sent on the API's current day", () => {
    expect(remindedToday({ last_reminded_at: "2026-12-06T09:15:00+08:00" }, "2026-12-06")).toBe(true);
    expect(remindedToday({ last_reminded_at: "2026-12-05T23:59:00+08:00" }, "2026-12-06")).toBe(false);
    expect(remindedToday({ last_reminded_at: null }, "2026-12-06")).toBe(false);
  });

  it("explains skip reasons in plain words", () => {
    expect(describeSkipReason("no_recipient")).toBe("no email on file");
    expect(describeSkipReason(null)).toBe("skipped");
  });
});

describe("SubscriptionDueSoonPanel", () => {
  it("lists bills with due badges, recipients, and reminder history", () => {
    renderPanel();
    const t = table();
    expect(t.getByText("Due today")).toBeInTheDocument();
    expect(t.getByText("In 5 days")).toBeInTheDocument();
    expect(t.getByText("Due tomorrow")).toBeInTheDocument();
    expect(t.getByText("ben@frost.test")).toBeInTheDocument();
    expect(t.getByText("No email on file")).toBeInTheDocument();
    expect(t.getByText("1 reminder sent")).toBeInTheDocument();
    expect(t.getByText(/Last attempt failed/)).toBeInTheDocument();
    expect(screen.getByText(/Test mode: reminders are recorded here/)).toBeInTheDocument();
  });

  it("disables sending when there is no email and labels resends", () => {
    renderPanel();
    const t = table();
    expect(t.getByRole("button", { name: /Send reminder for SUB-00003/ })).toBeDisabled();
    expect(t.getByRole("button", { name: /Send another reminder for SUB-00002/ })).toBeEnabled();
    // Only SUB-00001 has an email and no reminder today.
    expect(screen.getByRole("button", { name: /Remind all not reminded today \(1\)/ })).toBeEnabled();
  });

  it("sends one reminder and reports success", async () => {
    actions.sendSubscriptionReminderAction.mockResolvedValue({
      ok: true,
      reminder: { id: 9, recipient_emails: ["ana@polar.test"], status: "sent" },
      code: null,
      error: null,
    });
    const h = renderPanel();
    fireEvent.click(table().getByRole("button", { name: /Send reminder for SUB-00001/ }));
    await waitFor(() => expect(h.onFeedback).toHaveBeenCalledWith("success", "Reminder for SUB-00001 sent to ana@polar.test at Polar Air."));
    expect(actions.sendSubscriptionReminderAction).toHaveBeenCalledWith(1);
    expect(h.onRefresh).toHaveBeenCalled();
  });

  it("surfaces a delivery failure", async () => {
    actions.sendSubscriptionReminderAction.mockResolvedValue({
      ok: false,
      reminder: null,
      code: "mail_delivery_failed",
      error: "The reminder could not be delivered: Could not connect",
    });
    const h = renderPanel();
    fireEvent.click(table().getByRole("button", { name: /Send reminder for SUB-00001/ }));
    await waitFor(() => expect(h.onFeedback).toHaveBeenCalledWith("error", "The reminder could not be delivered: Could not connect"));
  });

  it("asks for confirmation before reminding everyone, then reports the counts", async () => {
    actions.sendDueSoonRemindersAction.mockResolvedValue({
      ok: true,
      sent: 1,
      failed: 0,
      skipped: 2,
      results: [],
      error: null,
    });
    const h = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /Remind all not reminded today/ }));
    const dialog = screen.getByRole("dialog", { name: /Send 1 payment reminder\?/ });
    expect(actions.sendDueSoonRemindersAction).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Send 1 reminder" }));
    await waitFor(() => expect(h.onFeedback).toHaveBeenCalledWith("success", "1 reminder sent, 2 skipped."));
    expect(actions.sendDueSoonRemindersAction).toHaveBeenCalledWith(7);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("cancelling the confirmation sends nothing", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /Remind all not reminded today/ }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(actions.sendDueSoonRemindersAction).not.toHaveBeenCalled();
  });

  it("shows an empty state that offers a wider window", () => {
    const h = renderPanel({
      data: { ...data, items: [], summary: { invoice_count: 0, total_balance_due: 0, not_reminded_today: 0, missing_email_count: 0 } },
    });
    expect(screen.getByText("No subscription bills due in the next 7 days")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show next 30 days" }));
    expect(h.onDaysChange).toHaveBeenCalledWith(30);
  });

  it("shows an error state with retry", () => {
    const h = renderPanel({ data: null, error: "Unable to load subscriptions coming due." });
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load subscriptions coming due.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(h.onRefresh).toHaveBeenCalled();
  });

  it("warns when email is not configured on the server", () => {
    renderPanel({ data: { ...data, mail_driver: "disabled" } });
    expect(screen.getByText(/Email sending is not set up yet/)).toBeInTheDocument();
  });
});
