"use client";

import { Printer, X } from "lucide-react";
import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { formatDate, formatMoney } from "@/lib/format";
import { quotationAttachmentSrc, type TenantQuotation } from "@/lib/quotations";

export interface QuotationPrintPreviewProps {
  quotation: TenantQuotation;
  businessName: string;
  businessAddress?: string | null;
  businessPhone?: string | null;
  businessEmail?: string | null;
  timezone: string;
  onClose: () => void;
}

export function QuotationPrintPreview({
  quotation,
  businessName,
  businessAddress,
  businessPhone,
  businessEmail,
  timezone,
  onClose,
}: QuotationPrintPreviewProps) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const currency = quotation.currency || "PHP";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quotation-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-xs print:static print:inset-auto print:bg-white print:p-0"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl print:max-h-none print:rounded-none print:border-0 print:shadow-none">
        {/* Toolbar (hidden when printing) */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-6 py-4 print:hidden">
          <div>
            <p className="caption-3 text-accent-strong">Quotation Proposal Preview</p>
            <h2 id="quotation-preview-title" className="heading-6 text-fg">
              {quotation.quote_number} &middot; {quotation.client_name}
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
              aria-label="Close preview"
              onClick={onClose}
              className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div className="flex-1 overflow-y-auto bg-surface-muted/40 p-4 sm:p-8 print:overflow-visible print:bg-white print:p-0">
          <article className="mx-auto max-w-[780px] rounded-xl border border-border bg-white p-8 text-slate-900 shadow-sm sm:p-12 print:max-w-none print:rounded-none print:border-0 print:p-6 print:shadow-none">
            {/* Business Letterhead */}
            <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0F294A] pb-5">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#0F294A]">{businessName}</h1>
                {businessAddress && <p className="mt-1 text-xs text-slate-600">{businessAddress}</p>}
                {(businessPhone || businessEmail) && (
                  <p className="mt-0.5 text-xs text-slate-600">
                    {[businessPhone, businessEmail].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-xs font-bold tracking-wider text-[#0284C7] uppercase">QUOTATION</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">
                  {quotation.quote_number}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Date: {formatDate(quotation.quote_date, timezone)}
                </p>
                {quotation.valid_until && (
                  <p className="text-xs text-slate-500">
                    Valid until: {formatDate(quotation.valid_until, timezone)}
                  </p>
                )}
              </div>
            </header>

            {/* Client Block */}
            <section className="mt-6 space-y-1 text-sm">
              <p className="font-bold text-slate-900 uppercase">{quotation.client_name}</p>
              {quotation.client_address && (
                <p className="whitespace-pre-line text-slate-700">{quotation.client_address}</p>
              )}
            </section>

            {/* Subject & Intro */}
            <section className="mt-6 space-y-3 text-sm">
              <p className="font-bold text-[#0F294A]">
                SUBJECT: <span className="uppercase">{quotation.subject}</span>
              </p>
              <p className="text-slate-800">Dear Sir/Madam:</p>
              {quotation.intro_text && (
                <p className="leading-relaxed whitespace-pre-line text-slate-700">
                  {quotation.intro_text}
                </p>
              )}
            </section>

            {/* Primary Rate Table (e.g. CLEANING RATE) */}
            <section className="mt-6">
              <h3 className="mb-2 text-xs font-bold tracking-wider text-[#0F294A] uppercase">
                {quotation.rate_section_title || "CLEANING RATE"}
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-sm">
                <thead>
                  <tr className="bg-[#0F294A] text-white">
                    <th className="border border-slate-300 px-3 py-2 text-left font-semibold">Description</th>
                    <th className="border border-slate-300 px-3 py-2 text-center font-semibold">Qty.</th>
                    <th className="border border-slate-300 px-3 py-2 text-right font-semibold">Unit Price</th>
                    <th className="border border-slate-300 px-3 py-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {quotation.items.map((item, idx) => (
                    <tr key={`${item.description}-${idx}`} className="even:bg-slate-50">
                      <td className="border border-slate-300 px-3 py-2 text-slate-900">
                        {item.description}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-center tabular-nums text-slate-800">
                        {item.quantity}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right tabular-nums text-slate-800">
                        {formatMoney(item.unit_price, currency)}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-medium tabular-nums text-slate-900">
                        {formatMoney(item.amount, currency)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold">
                    <td colSpan={3} className="border border-slate-300 px-3 py-2.5 text-right text-[#0F294A]">
                      TOTAL
                    </td>
                    <td className="border border-slate-300 px-3 py-2.5 text-right tabular-nums text-[#0F294A]">
                      {formatMoney(quotation.total_amount, currency)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* Inspection / Damage Photos (e.g. Repair Quotations) */}
            {quotation.attachments && quotation.attachments.length > 0 && (
              <section className="mt-6">
                <h3 className="mb-2 text-xs font-bold tracking-wider text-[#0F294A] uppercase">
                  INSPECTION / DAMAGE PHOTOS
                </h3>
                <div
                  className={`grid gap-4 ${
                    quotation.attachments.length === 1 ? "grid-cols-1 max-w-md" : "grid-cols-2"
                  }`}
                >
                  {quotation.attachments.map((att) => (
                    <figure
                      key={att.filename}
                      className="overflow-hidden rounded-lg border border-slate-300 bg-slate-50"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- authenticated tenant-scoped BFF image */}
                      <img
                        src={quotationAttachmentSrc(quotation.id, att.filename)}
                        alt={att.caption || `Inspection photo for ${quotation.quote_number}`}
                        className="max-h-72 w-full object-contain bg-white"
                      />
                      {att.caption && (
                        <figcaption className="border-t border-slate-200 px-3 py-1.5 text-xs text-slate-700">
                          {att.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {/* Optional Service Rate Table */}
            {quotation.service_rates.length > 0 && (
              <section className="mt-6">
                <h3 className="mb-2 text-xs font-bold tracking-wider text-[#0F294A] uppercase">
                  SERVICE RATE
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-[#0F294A]">
                      <th className="border border-slate-300 px-3 py-2 text-left font-semibold">Description</th>
                      <th className="border border-slate-300 px-3 py-2 text-center font-semibold">Quantity</th>
                      <th className="border border-slate-300 px-3 py-2 text-right font-semibold">Unit Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotation.service_rates.map((rate, idx) => (
                      <tr key={`${rate.description}-${idx}`} className="even:bg-slate-50">
                        <td className="border border-slate-300 px-3 py-2 text-slate-900">
                          {rate.description}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center text-slate-700">
                          {rate.unit_label || "Per Unit"}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right font-medium tabular-nums text-slate-900">
                          {formatMoney(rate.unit_rate, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {/* Inclusions */}
            {quotation.inclusions.length > 0 && (
              <section className="mt-6">
                <h3 className="mb-2 text-xs font-bold tracking-wider text-[#0F294A] uppercase">
                  INCLUSIONS
                </h3>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-800">
                  {quotation.inclusions.map((inc, idx) => (
                    <li key={`${inc}-${idx}`}>{inc}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Terms and Conditions */}
            {quotation.terms.length > 0 && (
              <section className="mt-6">
                <h3 className="mb-2 text-xs font-bold tracking-wider text-[#0F294A] uppercase">
                  TERMS AND CONDITIONS
                </h3>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-800">
                  {quotation.terms.map((term, idx) => (
                    <li key={`${term}-${idx}`}>{term}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Signatory */}
            {(quotation.signatory_name || quotation.signatory_title) && (
              <section className="mt-10 pt-4 text-sm">
                <p className="text-slate-600">Prepared by:</p>
                <div className="mt-8 inline-block min-w-56 border-t border-slate-400 pt-2">
                  {quotation.signatory_name && (
                    <p className="font-bold text-slate-900 uppercase">{quotation.signatory_name}</p>
                  )}
                  {quotation.signatory_title && (
                    <p className="text-xs text-slate-600">{quotation.signatory_title}</p>
                  )}
                </div>
              </section>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
