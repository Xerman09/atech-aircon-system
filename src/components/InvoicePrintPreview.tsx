"use client";

import { Printer, X } from "lucide-react";
import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { amountToWords } from "@/lib/amount-words";
import { formatDate, formatMoney } from "@/lib/format";
import type { TenantInvoice } from "@/lib/invoices";

export interface InvoicePrintPreviewProps {
  invoice: TenantInvoice;
  businessName: string;
  businessPhone?: string | null;
  businessEmail?: string | null;
  businessTagline?: string | null;
  paymentTerms?: string | null;
  serviceReportNo?: string | null;
  timeZone: string;
  onClose: () => void;
}

export function InvoicePrintPreview({
  invoice,
  businessName,
  businessPhone,
  businessEmail,
  businessTagline,
  paymentTerms,
  serviceReportNo,
  timeZone,
  onClose,
}: InvoicePrintPreviewProps) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const currency = invoice.currency || "PHP";
  const items = invoice.items ?? [];
  const words = amountToWords(invoice.total_amount, currency);
  const termsText =
    paymentTerms ||
    "Payment is due within seven (7) calendar days from the invoice date, unless otherwise agreed in writing.";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-print-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-xs print:static print:inset-auto print:bg-white print:p-0"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl print:max-h-none print:rounded-none print:border-0 print:shadow-none">
        {/* Toolbar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-6 py-4 print:hidden">
          <div>
            <p className="caption-3 text-accent-strong">Printable Service Charge Invoice</p>
            <h2 id="invoice-print-preview-title" className="heading-6 text-fg">
              {invoice.invoice_number} &middot; {invoice.customer_name ?? "Customer"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className={buttonClasses("primary", "sm")}
            >
              <Printer aria-hidden="true" className="size-4" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              aria-label="Close invoice preview"
              onClick={onClose}
              className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
        </div>

        {/* Printable Document */}
        <div className="flex-1 overflow-y-auto bg-surface-muted/40 p-4 sm:p-8 print:overflow-visible print:bg-white print:p-0">
          <article className="mx-auto max-w-[780px] rounded-xl border border-border bg-white p-6 text-slate-900 shadow-sm sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-4 print:shadow-none">
            {/* Header */}
            <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0F294A] pb-4">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#0F294A] uppercase">
                  {businessName}
                </h1>
                {(businessPhone || businessEmail) && (
                  <p className="mt-0.5 text-xs text-slate-600">
                    {[businessPhone, businessEmail].filter(Boolean).join(" | ")}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold tracking-wide text-[#0F294A] uppercase">
                  SERVICE CHARGE INVOICE
                </p>
                <p className="text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
                  AIRCON INSTALLATION &bull; CLEANING &bull; MAINTENANCE &bull; REPAIR
                </p>
              </div>
            </header>

            {/* Invoice Metadata Grid */}
            <table className="mt-4 w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="w-1/5 border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    INVOICE NO.
                  </td>
                  <td className="w-3/10 border border-slate-300 px-2.5 py-2 font-semibold tabular-nums">
                    {invoice.invoice_number}
                  </td>
                  <td className="w-1/5 border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    DATE ISSUED
                  </td>
                  <td className="w-3/10 border border-slate-300 px-2.5 py-2 tabular-nums">
                    {formatDate(invoice.issue_date, timeZone)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    SERVICE REPORT NO.
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 tabular-nums">
                    {serviceReportNo || "—"}
                  </td>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    PAYMENT DUE
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 tabular-nums">
                    {invoice.due_date ? formatDate(invoice.due_date, timeZone) : formatDate(invoice.issue_date, timeZone)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    BILL TO
                  </td>
                  <td colSpan={3} className="border border-slate-300 px-2.5 py-2 font-bold uppercase">
                    {invoice.customer_name ?? "—"}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    BILLING ADDRESS
                  </td>
                  <td colSpan={3} className="border border-slate-300 px-2.5 py-2">
                    {invoice.customer_address || "—"}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    CONTACT
                  </td>
                  <td colSpan={3} className="border border-slate-300 px-2.5 py-2">
                    {[invoice.customer_phone, invoice.customer_email].filter(Boolean).join(" · ") || "—"}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Details of Services and Charges */}
            <section className="mt-5">
              <h3 className="mb-2 text-xs font-bold tracking-wider text-[#0F294A] uppercase">
                DETAILS OF SERVICES AND CHARGES
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-[#0F294A] text-white">
                    <th className="w-12 border border-slate-300 px-2.5 py-2 text-center font-semibold">NO.</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-left font-semibold">DESCRIPTION</th>
                    <th className="w-16 border border-slate-300 px-2.5 py-2 text-center font-semibold">QTY.</th>
                    <th className="w-28 border border-slate-300 px-2.5 py-2 text-right font-semibold">UNIT RATE</th>
                    <th className="w-32 border border-slate-300 px-2.5 py-2 text-right font-semibold">AMOUNT</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={item.id ?? idx} className="even:bg-slate-50">
                      <td className="border border-slate-300 px-2.5 py-2 text-center tabular-nums text-slate-600">
                        {String(idx + 1).padStart(2, "0")}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-slate-900">
                        {item.description}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums">
                        {formatMoney(item.unit_price, currency)}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-right font-medium tabular-nums">
                        {formatMoney(item.line_total, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Amount in Words, Payment Method & Totals */}
            <table className="mt-4 w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td rowSpan={4} className="w-3/5 border border-slate-300 p-3 align-top">
                    <p className="font-bold text-[#0F294A] uppercase">AMOUNT IN WORDS</p>
                    <p className="mt-1 font-medium text-slate-900">{words}</p>
                    <p className="mt-4 font-bold text-[#0F294A] uppercase">PAYMENT METHOD</p>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-slate-800">
                      <span>&#9744; Cash</span>
                      <span>&#9744; Bank Transfer</span>
                      <span>&#9744; GCash</span>
                      <span>&#9744; Other: __________</span>
                    </div>
                  </td>
                  <td className="w-1/5 border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                    SUBTOTAL
                  </td>
                  <td className="w-1/5 border border-slate-300 px-2.5 py-2 text-right font-medium tabular-nums">
                    {formatMoney(invoice.subtotal, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                    DISCOUNT
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums">
                    {formatMoney(invoice.discount_total, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                    TAX / VAT
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums">
                    {invoice.tax_total > 0 ? formatMoney(invoice.tax_total, currency) : "For applicable tax treatment"}
                  </td>
                </tr>
                <tr className="bg-slate-100">
                  <td className="border border-slate-300 px-2.5 py-2.5 font-extrabold text-[#0F294A]">
                    TOTAL AMOUNT DUE
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2.5 text-right text-sm font-extrabold tabular-nums text-[#0F294A]">
                    {formatMoney(invoice.total_amount, currency)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Payment Terms & Remarks */}
            <table className="mt-4 w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="w-1/4 border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    PAYMENT TERMS
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 text-slate-800">{termsText}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    REMARKS
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 text-slate-800">
                    {invoice.notes ||
                      "Final charges are based on the actual services performed and the approved quotation."}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Signatures */}
            <div className="mt-10 grid gap-8 text-center text-xs sm:grid-cols-2">
              <div>
                <div className="mx-auto max-w-64 border-t border-slate-400 pt-2">
                  <p className="font-bold text-[#0F294A] uppercase">PREPARED BY</p>
                  <p className="text-[11px] text-slate-500">Printed Name / Signature / Date</p>
                </div>
              </div>
              <div>
                <div className="mx-auto max-w-64 border-t border-slate-400 pt-2">
                  <p className="font-bold text-[#0F294A] uppercase">RECEIVED / ACKNOWLEDGED BY</p>
                  <p className="text-[11px] text-slate-500">Printed Name / Signature / Date</p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <footer className="mt-8 border-t border-slate-300 pt-3 text-center text-[11px] font-semibold text-slate-600">
              RESIDENTIAL &bull; COMMERCIAL &bull; RELIABLE SERVICE
              {businessTagline ? `  |  “${businessTagline}”` : ""}
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
