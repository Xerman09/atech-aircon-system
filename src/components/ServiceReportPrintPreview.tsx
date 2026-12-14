"use client";

import { Printer, X } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { formatDate } from "@/lib/format";
import type { ServiceLog } from "@/lib/services";
import { UNIT_TYPE_LABELS, type UnitTypeCode } from "@/lib/units";

const WORKS_CHECKLIST = [
  "Cleaned air filters",
  "Cleaned evaporator coil",
  "Cleaned condenser unit",
  "Cleared drain line",
  "Checked refrigerant pressure / level",
  "Checked electrical connections",
  "Tested unit operation",
] as const;

export interface ServiceReportPrintPreviewProps {
  log: ServiceLog;
  businessName: string;
  businessPhone?: string | null;
  businessEmail?: string | null;
  businessTagline?: string | null;
  customerAddress?: string | null;
  unitHorsepower?: number | null;
  timeZone: string;
  onClose: () => void;
}

export function ServiceReportPrintPreview({
  log,
  businessName,
  businessPhone,
  businessEmail,
  businessTagline,
  customerAddress,
  unitHorsepower,
  timeZone,
  onClose,
}: ServiceReportPrintPreviewProps) {
  const isPmsOrCleaning = log.service_type === "pms" || log.service_type === "cleaning";
  const [checkedWorks, setCheckedWorks] = useState<Record<string, boolean>>(() => ({
    "Cleaned air filters": isPmsOrCleaning,
    "Cleaned evaporator coil": isPmsOrCleaning,
    "Cleaned condenser unit": isPmsOrCleaning,
    "Cleared drain line": isPmsOrCleaning,
    "Checked refrigerant pressure / level": isPmsOrCleaning || log.service_type === "freon_charging",
    "Checked electrical connections": true,
    "Tested unit operation": log.status === "completed",
  }));
  const [otherWork, setOtherWork] = useState(log.parts_used ?? "");
  const [condition, setCondition] = useState<"normal" | "recommendation" | "needs_repair">(
    log.service_type === "repair" && log.status !== "completed" ? "needs_repair" : "normal",
  );
  const [techPosition, setTechPosition] = useState("Aircon Technician");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const reportNo = `SR-${log.service_date.slice(0, 4)}-${String(log.id).padStart(4, "0")}`;
  const unitTypeLabel =
    log.unit_type && log.unit_type in UNIT_TYPE_LABELS
      ? UNIT_TYPE_LABELS[log.unit_type as UnitTypeCode]
      : (log.unit_type ?? "Aircon Unit");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-report-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-xs print:static print:inset-auto print:bg-white print:p-0"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl print:max-h-none print:rounded-none print:border-0 print:shadow-none">
        {/* Toolbar (hidden on print) */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-6 py-4 print:hidden">
          <div>
            <p className="caption-3 text-accent-strong">Printable Aircon Service Report</p>
            <h2 id="service-report-preview-title" className="heading-6 text-fg">
              {reportNo} &middot; {log.customer_name ?? "Customer"}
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
              aria-label="Close service report preview"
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
            {/* Header Banner */}
            <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#0F294A] pb-4">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#0F294A] uppercase">
                  {businessName}
                </h1>
                {businessTagline && (
                  <p className="text-xs font-semibold text-[#0284C7]">{businessTagline}</p>
                )}
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold tracking-wide text-[#0F294A] uppercase">
                  SERVICE REPORT
                </p>
                <p className="text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
                  AIRCON INSTALLATION &bull; CLEANING &bull; MAINTENANCE &bull; REPAIR
                </p>
              </div>
            </header>

            {/* Client & Report Metadata Grid */}
            <table className="mt-4 w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="w-1/5 border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    CLIENT / DEPARTMENT
                  </td>
                  <td className="w-3/10 border border-slate-300 px-2.5 py-2 font-semibold">
                    {log.customer_name ?? "—"}
                  </td>
                  <td className="w-1/5 border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    REPORT NO.
                  </td>
                  <td className="w-3/10 border border-slate-300 px-2.5 py-2 font-semibold tabular-nums">
                    {reportNo}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    LOCATION / AREA
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2">
                    {customerAddress || log.unit_room_location || "—"}
                  </td>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    DATE OF SERVICE
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 tabular-nums">
                    {formatDate(log.service_date, timeZone)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    UNIT NO.
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 tabular-nums">
                    UNIT-{String(log.customer_unit_id).padStart(4, "0")}
                  </td>
                  <td className="border border-slate-300 bg-slate-100 px-2.5 py-2 font-bold text-[#0F294A]">
                    SERVICE TYPE
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2">
                    <span className="mr-3 inline-flex items-center gap-1">
                      <span className="inline-block size-3 border border-slate-600 text-center text-[9px] leading-3 font-bold">
                        {isPmsOrCleaning ? "X" : ""}
                      </span>
                      <span>Preventive Maintenance</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block size-3 border border-slate-600 text-center text-[9px] leading-3 font-bold">
                        {!isPmsOrCleaning ? "X" : ""}
                      </span>
                      <span>General / Repair</span>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Unit Information + Works Performed */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded border border-slate-300 p-3 text-xs">
                <h3 className="mb-2 border-b border-slate-200 pb-1 font-bold tracking-wide text-[#0F294A] uppercase">
                  UNIT INFORMATION
                </h3>
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-2 border-b border-dotted border-slate-200 pb-1">
                    <dt className="text-slate-600">Equipment Type</dt>
                    <dd className="font-semibold text-slate-900">{unitTypeLabel}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-dotted border-slate-200 pb-1">
                    <dt className="text-slate-600">Brand</dt>
                    <dd className="font-semibold text-slate-900">{log.unit_brand ?? "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-dotted border-slate-200 pb-1">
                    <dt className="text-slate-600">Model No.</dt>
                    <dd className="font-semibold text-slate-900">{log.unit_model ?? "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-dotted border-slate-200 pb-1">
                    <dt className="text-slate-600">Serial No.</dt>
                    <dd className="font-semibold text-slate-900">{log.unit_serial_number ?? "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-dotted border-slate-200 pb-1">
                    <dt className="text-slate-600">Capacity (HP)</dt>
                    <dd className="font-semibold text-slate-900">
                      {unitHorsepower !== null && unitHorsepower !== undefined ? `${unitHorsepower} HP` : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-600">Unit Location</dt>
                    <dd className="font-semibold text-slate-900">{log.unit_room_location ?? "—"}</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded border border-slate-300 p-3 text-xs">
                <h3 className="mb-2 border-b border-slate-200 pb-1 font-bold tracking-wide text-[#0F294A] uppercase">
                  SERVICE DETAILS | WORKS PERFORMED
                </h3>
                <ul className="space-y-1.5">
                  {WORKS_CHECKLIST.map((label) => (
                    <li key={label} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(checkedWorks[label])}
                        onChange={(e) =>
                          setCheckedWorks((prev) => ({ ...prev, [label]: e.target.checked }))
                        }
                        className="size-3.5 accent-[#0F294A]"
                      />
                      <span>{label}</span>
                    </li>
                  ))}
                  <li className="flex items-center gap-2 pt-1">
                    <span className="shrink-0 font-medium text-slate-600">Others:</span>
                    <input
                      type="text"
                      value={otherWork}
                      onChange={(e) => setOtherWork(e.target.value)}
                      placeholder="Parts / freon / additional work"
                      className="w-full border-b border-slate-300 bg-transparent px-1 py-0.5 text-xs text-slate-900 focus:outline-none"
                    />
                  </li>
                </ul>
              </div>
            </div>

            {/* Unit Condition + Notes/Recommendations */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded border border-slate-300 p-3 text-xs">
                <h3 className="mb-2 border-b border-slate-200 pb-1 font-bold tracking-wide text-[#0F294A] uppercase">
                  UNIT CONDITION | AFTER SERVICE
                </h3>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="unit-condition"
                      checked={condition === "normal"}
                      onChange={() => setCondition("normal")}
                      className="accent-[#0F294A]"
                    />
                    <span>Operating normally</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="unit-condition"
                      checked={condition === "recommendation"}
                      onChange={() => setCondition("recommendation")}
                      className="accent-[#0F294A]"
                    />
                    <span>With recommendation</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="unit-condition"
                      checked={condition === "needs_repair"}
                      onChange={() => setCondition("needs_repair")}
                      className="accent-[#0F294A]"
                    />
                    <span>Needs repair / parts replacement</span>
                  </label>
                </div>
              </div>

              <div className="rounded border border-slate-300 p-3 text-xs">
                <h3 className="mb-2 border-b border-slate-200 pb-1 font-bold tracking-wide text-[#0F294A] uppercase">
                  NOTES / RECOMMENDATIONS
                </h3>
                <p className="min-h-16 whitespace-pre-line text-slate-800">
                  {log.remarks || "Unit inspected and tested after servicing."}
                  {log.freon_type
                    ? `\nFreon: ${log.freon_type}${log.freon_used_kg !== null ? ` (${log.freon_used_kg} kg)` : ""}`
                    : ""}
                  {log.next_pms_due_date
                    ? `\nNext Recommended PMS: ${formatDate(log.next_pms_due_date, timeZone)}`
                    : ""}
                </p>
              </div>
            </div>

            {/* Service Result */}
            <div className="mt-4 rounded border border-slate-300 text-xs">
              <div className="bg-[#0F294A] px-3 py-1.5 text-center font-bold tracking-wider text-white uppercase">
                SERVICE RESULT
              </div>
              <div className="flex flex-wrap items-center justify-around gap-4 px-4 py-2.5">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="inline-block size-3.5 border border-slate-700 text-center text-[10px] leading-3.5 font-bold">
                    {log.status === "completed" ? "X" : ""}
                  </span>
                  <span>SERVICE COMPLETED</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="inline-block size-3.5 border border-slate-700 text-center text-[10px] leading-3.5 font-bold">
                    {log.status !== "completed" ? "X" : ""}
                  </span>
                  <span>FOR FOLLOW-UP / FURTHER ACTION</span>
                </span>
              </div>
            </div>

            {/* Technician Details & Acknowledgment */}
            <div className="mt-4 overflow-hidden rounded border border-slate-300 text-xs">
              <div className="bg-slate-100 px-3 py-1.5 text-center font-bold tracking-wider text-[#0F294A] uppercase">
                TECHNICIAN DETAILS &amp; ACKNOWLEDGMENT
              </div>
              <table className="w-full border-collapse">
                <tbody>
                  <tr>
                    <td className="w-1/5 border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                      TECHNICIAN NAME
                    </td>
                    <td className="w-3/10 border border-slate-300 px-2.5 py-2 font-semibold">
                      {log.technician_name || "—"}
                    </td>
                    <td className="w-1/5 border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                      TECHNICIAN SIGNATURE
                    </td>
                    <td className="w-3/10 border border-slate-300 px-2.5 py-2" />
                  </tr>
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                      POSITION
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2">
                      <input
                        type="text"
                        value={techPosition}
                        onChange={(e) => setTechPosition(e.target.value)}
                        className="w-full bg-transparent text-xs text-slate-900 focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                      CLIENT / REPRESENTATIVE
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2" />
                  </tr>
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                      CONTACT NO.
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2">
                      {businessPhone || log.customer_phone || "—"}
                    </td>
                    <td className="border border-slate-300 bg-slate-50 px-2.5 py-2 font-bold text-[#0F294A]">
                      DATE SIGNED
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2" />
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <footer className="mt-5 border-t border-slate-300 pt-3 text-center text-[11px] text-slate-600">
              <p>
                {[businessPhone, businessEmail, "RESIDENTIAL • COMMERCIAL • RELIABLE SERVICE"]
                  .filter(Boolean)
                  .join("  |  ")}
              </p>
              <p className="mt-0.5 font-bold text-[#0F294A] uppercase">
                {businessName}
                {businessTagline ? `  •  “${businessTagline}”` : ""}
              </p>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
