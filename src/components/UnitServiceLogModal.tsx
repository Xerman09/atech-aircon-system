"use client";

import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  Plus,
  User,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { PmsDueBadge } from "@/components/ServiceHistoryView";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { formatDate } from "@/lib/format";
import { createUnitServiceLogAction, fetchUnitServiceLogsAction } from "@/lib/service-actions";
import {
  SERVICE_TYPE_LABELS,
  type ServiceLog,
  type ServiceLogStatus,
  type ServiceLogType,
} from "@/lib/services";
import type { CustomerUnit } from "@/lib/units";

const SERVICE_TYPE_OPTIONS: { code: ServiceLogType; label: string }[] = [
  { code: "cleaning", label: "General Cleaning" },
  { code: "pms", label: "Preventive Maintenance (PMS)" },
  { code: "installation", label: "Installation" },
  { code: "repair", label: "Repair / Troubleshooting" },
  { code: "freon_charging", label: "Freon Charging" },
  { code: "inspection", label: "Inspection / Checkup" },
  { code: "dismantling", label: "Dismantling / Pullout" },
  { code: "other", label: "Other Service" },
];

const LABEL_TO_TYPE = new Map(SERVICE_TYPE_OPTIONS.map((o) => [o.label, o.code]));
const STATUS_OPTIONS: ServiceLogStatus[] = ["completed", "scheduled", "in_progress", "cancelled"];

function todayIso(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function addMonthsIso(baseIso: string, months: number): string {
  const d = baseIso ? new Date(`${baseIso}T12:00:00Z`) : new Date();
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export interface UnitServiceLogModalProps {
  slug: string;
  customerId: number;
  unit: CustomerUnit;
  timeZone: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function UnitServiceLogModal({
  slug,
  customerId,
  unit,
  timeZone,
  onClose,
  onSaved,
}: UnitServiceLogModalProps) {
  const [logs, setLogs] = useState<ServiceLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState<string | null>(null);

  const [serviceDate, setServiceDate] = useState(() => todayIso());
  const [serviceTypeLabel, setServiceTypeLabel] = useState("Preventive Maintenance (PMS)");
  const [status, setStatus] = useState<ServiceLogStatus>("completed");
  const [technicianName, setTechnicianName] = useState("");
  const [partsUsed, setPartsUsed] = useState("");
  const [freonType, setFreonType] = useState("");
  const [freonKg, setFreonKg] = useState("");
  const [remarks, setRemarks] = useState("");
  const [nextPmsDate, setNextPmsDate] = useState(() => addMonthsIso(todayIso(), 3));

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    fetchUnitServiceLogsAction(slug, unit.id).then((res) => {
      if (!active) return;
      setLoadingLogs(false);
      if (res.ok) {
        setLogs(res.logs);
      } else {
        setLogsError(res.error ?? "Unable to load service history.");
      }
    });
    return () => {
      active = false;
    };
  }, [slug, unit.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!serviceDate) {
      setFieldErrors({ service_date: "Service date is required." });
      return;
    }

    const parsedFreonKg = freonKg.trim() === "" ? null : Number(freonKg.trim());
    if (parsedFreonKg !== null && (!Number.isFinite(parsedFreonKg) || parsedFreonKg < 0)) {
      setFieldErrors({ freon_used_kg: "Enter a non-negative refrigerant weight in kg." });
      return;
    }

    setSaving(true);
    const res = await createUnitServiceLogAction(slug, {
      customerId,
      unitId: unit.id,
      service_date: serviceDate,
      service_type: LABEL_TO_TYPE.get(serviceTypeLabel) ?? "pms",
      status,
      technician_name: technicianName.trim() || null,
      parts_used: partsUsed.trim() || null,
      freon_type: freonType.trim() || null,
      freon_used_kg: parsedFreonKg,
      remarks: remarks.trim() || null,
      next_pms_due_date: nextPmsDate || null,
    });
    setSaving(false);

    if (!res.ok || !res.log) {
      setFieldErrors(res.fieldErrors);
      setFormError(res.error ?? "Unable to save service record.");
      return;
    }

    onSaved(`Logged ${serviceTypeLabel} for ${unit.brand} ${unit.model ?? "unit"}.`);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[var(--overlay)] p-4"
    >
      <div className="my-auto max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="caption-3 text-accent-strong">Service History &amp; PMS Log</p>
            <h2 id="service-modal-title" className="mt-1 heading-6 text-fg">
              {unit.brand} {unit.model ?? ""}
              {unit.room_location ? ` — ${unit.room_location}` : ""}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        {/* Log New Service Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
          <h3 className="title-2 text-fg">Log New Service</h3>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-surface-muted p-3.5 body-6 text-destructive"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="svc-date" className="title-4 text-fg">
                Service Date <span className="text-destructive">*</span>
              </label>
              <input
                id="svc-date"
                type="date"
                required
                value={serviceDate}
                onChange={(e) => setServiceDate(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
              />
              {fieldErrors.service_date && (
                <span className="caption-5 text-destructive">{fieldErrors.service_date}</span>
              )}
            </div>

            <Combobox
              label="Service Type"
              allLabel="Select service type"
              options={SERVICE_TYPE_OPTIONS.map((o) => o.label)}
              value={serviceTypeLabel}
              onChange={(v) => {
                if (v) setServiceTypeLabel(v);
              }}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="svc-tech" className="title-4 text-fg">
                Assigned Technician
              </label>
              <input
                id="svc-tech"
                type="text"
                value={technicianName}
                onChange={(e) => setTechnicianName(e.target.value)}
                placeholder="Rico Santos"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
              />
            </div>

            <Combobox
              label="Job Status"
              allLabel="Select status"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(v) => {
                if (v) setStatus(v as ServiceLogStatus);
              }}
            />

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="svc-parts" className="title-4 text-fg">
                Parts / Materials Used
              </label>
              <input
                id="svc-parts"
                type="text"
                value={partsUsed}
                onChange={(e) => setPartsUsed(e.target.value)}
                placeholder="Capacitor 35uF, drain hose clamp, coil cleaner"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="svc-freon-type" className="title-4 text-fg">
                Refrigerant / Freon Type
              </label>
              <input
                id="svc-freon-type"
                type="text"
                value={freonType}
                onChange={(e) => setFreonType(e.target.value)}
                placeholder="R32 / R410A / R22"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="svc-freon-kg" className="title-4 text-fg">
                Freon Used (kg)
              </label>
              <input
                id="svc-freon-kg"
                type="number"
                min="0"
                step="0.05"
                value={freonKg}
                onChange={(e) => setFreonKg(e.target.value)}
                placeholder="0.45"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg tabular-nums"
              />
              {fieldErrors.freon_used_kg && (
                <span className="caption-5 text-destructive">{fieldErrors.freon_used_kg}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="svc-next-pms" className="title-4 text-fg">
                  Next PMS Due Date
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNextPmsDate(addMonthsIso(serviceDate, 3))}
                    className="rounded-md bg-surface-muted px-2 py-1 caption-5 font-semibold text-accent-strong hover:underline"
                  >
                    +3 Months
                  </button>
                  <button
                    type="button"
                    onClick={() => setNextPmsDate(addMonthsIso(serviceDate, 6))}
                    className="rounded-md bg-surface-muted px-2 py-1 caption-5 font-semibold text-accent-strong hover:underline"
                  >
                    +6 Months
                  </button>
                </div>
              </div>
              <input
                id="svc-next-pms"
                type="date"
                value={nextPmsDate}
                onChange={(e) => setNextPmsDate(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
              />
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="svc-remarks" className="title-4 text-fg">
                Technician Remarks / Findings
              </label>
              <textarea
                id="svc-remarks"
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Evaporator coil washed, drain pan cleared, ampere draw 4.2A normal."
                className="w-full rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-base text-fg"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className={buttonClasses("secondary", "md")}>
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className={buttonClasses("primary", "md", "disabled:opacity-60")}
            >
              {saving ? (
                <>
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                  <span>Saving service log...</span>
                </>
              ) : (
                <>
                  <Plus aria-hidden="true" className="size-4" />
                  <span>Save Service Log</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Unit Service History Timeline */}
        <div className="mt-8 border-t border-border pt-6">
          <h3 className="title-2 text-fg">Historical Service Logs ({logs.length})</h3>
          {loadingLogs ? (
            <div aria-busy="true" className="mt-3 flex flex-col gap-2">
              <div className="skeleton h-16 rounded-lg" />
              <div className="skeleton h-16 rounded-lg" />
            </div>
          ) : logsError ? (
            <p role="alert" className="mt-3 body-6 text-destructive">
              {logsError}
            </p>
          ) : logs.length === 0 ? (
            <p className="mt-2 body-6 text-fg-muted">
              No past services recorded for this unit yet.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-surface-muted p-4 body-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-fg">
                        {SERVICE_TYPE_LABELS[log.service_type] ?? log.service_type}
                      </span>
                      <span className="text-fg-muted tabular-nums">
                        &middot; {formatDate(log.service_date, timeZone)}
                      </span>
                    </div>
                    <PmsDueBadge
                      dueDate={log.next_pms_due_date}
                      state={log.pms_due_state}
                      timeZone={timeZone}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-4 caption-5 text-fg-muted">
                    <span className="inline-flex items-center gap-1">
                      <User aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>{log.technician_name || "Unassigned"}</span>
                    </span>
                    {log.parts_used && (
                      <span className="inline-flex items-center gap-1">
                        <Wrench aria-hidden="true" className="size-3.5 text-accent-strong" />
                        <span>{log.parts_used}</span>
                      </span>
                    )}
                    {(log.freon_type || log.freon_used_kg !== null) && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CheckCircle2 aria-hidden="true" className="size-3.5 text-success" />
                        <span>
                          {log.freon_type ?? "Freon"}
                          {log.freon_used_kg !== null ? ` (${log.freon_used_kg} kg)` : ""}
                        </span>
                      </span>
                    )}
                    {log.next_pms_due_date && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar aria-hidden="true" className="size-3.5 text-accent-strong" />
                        <span>Next PMS: {formatDate(log.next_pms_due_date, timeZone)}</span>
                      </span>
                    )}
                  </div>
                  {log.remarks && <p className="text-fg">{log.remarks}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
