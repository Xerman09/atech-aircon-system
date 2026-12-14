import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SubscriptionInvoiceItem } from "@/lib/super-admin/billing";
import { addDaysIso, makeIdempotencyKey, type BillableBusiness } from "./labels";
import { SubscriptionBillModal } from "./SubscriptionBillModal";
import { SubscriptionPaymentModal } from "./SubscriptionPaymentModal";

const actions = vi.hoisted(() => ({
  createSubscriptionInvoiceAction: vi.fn(),
  postSubscriptionPaymentAction: vi.fn(),
}));
vi.mock("@/lib/super-admin-actions", () => actions);

const businesses: BillableBusiness[] = [
  { id: 1, name: "Polar Air", slug: "polar-air", plan: "starter", label: "Polar Air (polar-air)" },
  { id: 2, name: "Arctic Cooling Pros", slug: "arctic-cooling", plan: "pro", label: "Arctic Cooling Pros (arctic-cooling)" },
];
const planPrices = { free: 0, starter: 999, pro: 1999, studio: 2999, enterprise: 4999 };

const invoice: SubscriptionInvoiceItem = {
  id: 10,
  business_id: 2,
  business_name: "Arctic Cooling Pros",
  business_slug: "arctic-cooling",
  invoice_number: "SUB-2026-0001",
  plan_key: "pro",
  billing_period_start: "2026-11-01",
  billing_period_end: "2026-11-30",
  issue_date: "2026-11-01",
  due_date: "2026-11-08",
  amount_due: 1999,
  amount_paid: 500,
  balance_due: 1499,
  status: "partially_paid",
  days_overdue: 26,
  notes: null,
  created_at: "2026-11-01 09:00:00",
};

beforeEach(() => {
  actions.createSubscriptionInvoiceAction.mockReset();
  actions.postSubscriptionPaymentAction.mockReset();
});

describe("subscription billing helpers", () => {
  it("adds days across month boundaries", () => {
    expect(addDaysIso("2026-11-28", 7)).toBe("2026-12-05");
  });

  it("makes a distinct idempotency key per call, scoped to the invoice", () => {
    const a = makeIdempotencyKey(10);
    const b = makeIdempotencyKey(10);
    expect(a).toMatch(/^subpay-10-/);
    expect(a).not.toBe(b);
  });
});

describe("SubscriptionBillModal", () => {
  it("prefills the preselected business and its plan price", () => {
    render(
      <SubscriptionBillModal
        businesses={businesses}
        planPrices={planPrices}
        timeZone="Asia/Manila"
        preselectBusinessId={2}
        onClose={vi.fn()}
        onIssued={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog", { name: /Issue Subscription Bill/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Fee Amount/i)).toHaveValue(1999);
  });

  it("closes on Escape", () => {
    const onClose = vi.fn();
    render(
      <SubscriptionBillModal businesses={businesses} planPrices={planPrices} timeZone="Asia/Manila" onClose={onClose} onIssued={vi.fn()} />,
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("submits for the chosen business and reports the issued invoice", async () => {
    const issued = { ...invoice, id: 11, invoice_number: "SUB-2026-0002" };
    actions.createSubscriptionInvoiceAction.mockResolvedValue({ ok: true, invoice: issued, error: null });
    const onIssued = vi.fn();
    render(
      <SubscriptionBillModal
        businesses={businesses}
        planPrices={planPrices}
        timeZone="Asia/Manila"
        preselectBusinessId={2}
        onClose={vi.fn()}
        onIssued={onIssued}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Issue Invoice/i }));
    await waitFor(() => expect(onIssued).toHaveBeenCalledWith(issued, "Arctic Cooling Pros"));
    expect(actions.createSubscriptionInvoiceAction).toHaveBeenCalledWith(
      expect.objectContaining({ business_id: 2, plan_key: "pro", amount_due: 1999 }),
    );
  });
});

describe("SubscriptionPaymentModal", () => {
  it("prefills the remaining balance", () => {
    render(<SubscriptionPaymentModal invoice={invoice} timeZone="Asia/Manila" onClose={vi.fn()} onPosted={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: /Record Subscription Payment/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Collected Amount/i)).toHaveValue(1499);
  });

  it("refuses an amount above the remaining balance without calling the API", async () => {
    render(<SubscriptionPaymentModal invoice={invoice} timeZone="Asia/Manila" onClose={vi.fn()} onPosted={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/Collected Amount/i), { target: { value: "2000" } });
    fireEvent.submit(screen.getByRole("button", { name: /Post Payment/i }).closest("form")!);
    expect(await screen.findByText(/cannot exceed remaining balance/i)).toBeInTheDocument();
    expect(actions.postSubscriptionPaymentAction).not.toHaveBeenCalled();
  });

  it("reuses one idempotency key when a failed submit is retried", async () => {
    actions.postSubscriptionPaymentAction
      .mockResolvedValueOnce({ ok: false, payment: null, error: "Network error" })
      .mockResolvedValueOnce({ ok: true, payment: { id: 5, amount: 1499 }, error: null });
    const onPosted = vi.fn();
    render(<SubscriptionPaymentModal invoice={invoice} timeZone="Asia/Manila" onClose={vi.fn()} onPosted={onPosted} />);

    const submit = screen.getByRole("button", { name: /Post Payment/i });
    fireEvent.click(submit);
    expect(await screen.findByText("Network error")).toBeInTheDocument();
    fireEvent.click(submit);
    await waitFor(() => expect(onPosted).toHaveBeenCalledTimes(1));

    const [first, second] = actions.postSubscriptionPaymentAction.mock.calls.map((c) => c[0].idempotency_key);
    expect(first).toMatch(/^subpay-10-/);
    expect(second).toBe(first);
  });
});
