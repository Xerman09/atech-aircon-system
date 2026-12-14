"use client";

import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit3,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Snowflake,
  UserRound,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import type { TenantCustomer } from "@/lib/crm";
import { formatDate } from "@/lib/format";
import { loadCustomerServiceLogsAction } from "@/lib/service-actions";
import { SERVICE_TYPE_LABELS, type ServiceLog, type ServiceLogStatus } from "@/lib/services";
import { loadCustomerUnitsAction, saveCustomerUnitAction } from "@/lib/unit-actions";
import { UNIT_TYPE_LABELS, type CustomerUnit, type UnitStatus, type UnitTypeCode } from "@/lib/units";

const UNIT_TYPE_ENTRIES: [UnitTypeCode, string][] = [
  ["split", "Split Type"],
  ["window", "Window Type"],
  ["floor_mounted", "Floor Mounted"],
  ["cassette", "Cassette"],
  ["ducted", "Ducted"],
  ["portable", "Portable"],
  ["other", "Other"],
];
const UNIT_TYPE_OPTIONS = UNIT_TYPE_ENTRIES.map(([, label]) => label);
const LABEL_TO_UNIT_TYPE = Object.fromEntries(
  UNIT_TYPE_ENTRIES.map(([code, label]) => [label, code]),
) as Record<string, UnitTypeCode>;

const STATUS_ENTRIES: [UnitStatus, string][] = [
  ["active", "Active"],
  ["inactive", "Inactive"],
  ["removed", "Removed"],
];
const STATUS_OPTIONS = STATUS_ENTRIES.map(([, label]) => label);
const LABEL_TO_STATUS = Object.fromEntries(
  STATUS_ENTRIES.map(([code, label]) => [label, code]),
) as Record<string, UnitStatus>;
const STATUS_TO_LABEL = Object.fromEntries(STATUS_ENTRIES) as Record<UnitStatus, string>;

const SERVICE_STATUS_LABELS: Record<ServiceLogStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export interface CustomerUnitsModalProps {
  slug: string;
  basePath: string;
  customer: TenantCustomer;
  timeZone: string;
  onClose: () => void;
  onUnitsChanged: () => void;
}

export function CustomerUnitsModal({
  slug,
  basePath,
  customer,
  timeZone,
  onClose,
  onUnitsChanged,
}: CustomerUnitsModalProps) {
  const [activeTab, setActiveTab] = useState<"units" | "services">("units");
  const [units, setUnits] = useState<CustomerUnit[]>([]);
  const [serviceLogs, setServiceLogs] = useState<ServiceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Inline Add / Edit AC Unit form inside the modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingUnitId, setEditingUnitId] = useState<number | null>(null);
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [unitType, setUnitType] = useState<UnitTypeCode>("split");
  const [horsepower, setHorsepower] = useState("");
  const [isInverter, setIsInverter] = useState(true);
  const [serialNumber, setSerialNumber] = useState("");
  const [roomLocation, setRoomLocation] = useState("");
  const [installDate, setInstallDate] = useState("");
  const [warrantyUntil, setWarrantyUntil] = useState("");
  const [status, setStatus] = useState<UnitStatus>("active");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setServicesError(null);
    const [unitsRes, logsRes] = await Promise.all([
      loadCustomerUnitsAction(slug, customer.id),
      loadCustomerServiceLogsAction(slug, customer.id),
    ]);
    setLoading(false);
    if (!unitsRes.ok) {
      setLoadError(unitsRes.error ?? "Unable to load AC units for this customer.");
    } else {
      setUnits(unitsRes.units);
    }
    if (!logsRes.ok) {
      setServicesError(logsRes.error ?? "Unable to load service history for this customer.");
    } else {
      setServiceLogs(logsRes.logs);
    }
  }, [slug, customer.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch customer AC units and services when modal opens
    void fetchData();
  }, [fetchData]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function openNewUnitForm() {
    setEditingUnitId(null);
    setBrand("");
    setModel("");
    setUnitType("split");
    setHorsepower("");
    setIsInverter(true);
    setSerialNumber("");
    setRoomLocation("");
    setInstallDate("");
    setWarrantyUntil("");
    setStatus("active");
    setNotes("");
    setFieldErrors({});
    setFeedback(null);
    setFormOpen(true);
  }

  function openEditUnitForm(unit: CustomerUnit) {
    setEditingUnitId(unit.id);
    setBrand(unit.brand);
    setModel(unit.model ?? "");
    setUnitType(unit.unit_type);
    setHorsepower(unit.horsepower !== null ? String(unit.horsepower) : "");
    setIsInverter(unit.is_inverter);
    setSerialNumber(unit.serial_number ?? "");
    setRoomLocation(unit.room_location ?? "");
    setInstallDate(unit.install_date ?? "");
    setWarrantyUntil(unit.warranty_until ?? "");
    setStatus(unit.status);
    setNotes(unit.notes ?? "");
    setFieldErrors({});
    setFeedback(null);
    setFormOpen(true);
  }

  async function handleSaveUnit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setFeedback(null);

    const parsedHp = horsepower.trim() === "" ? null : Number(horsepower);
    const res = await saveCustomerUnitAction(slug, {
      id: editingUnitId ?? undefined,
      customerId: customer.id,
      brand: brand.trim(),
      model: model.trim() || null,
      unit_type: unitType,
      horsepower: parsedHp !== null && Number.isFinite(parsedHp) ? parsedHp : null,
      is_inverter: isInverter,
      serial_number: serialNumber.trim() || null,
      room_location: roomLocation.trim() || null,
      install_date: installDate || null,
      warranty_until: warrantyUntil || null,
      status,
      notes: notes.trim() || null,
    });

    setSaving(false);
    if (!res.ok || !res.unit) {
      setFieldErrors(res.fieldErrors);
      setFeedback({ type: "error", message: res.error ?? "Unable to save AC unit." });
      return;
    }

    setFormOpen(false);
    setFeedback({
      type: "success",
      message: editingUnitId
        ? `Updated ${res.unit.brand} ${res.unit.model ?? ""} AC unit.`
        : `Registered ${res.unit.brand} ${res.unit.model ?? ""} AC unit.`,
    });
    await fetchData();
    onUnitsChanged();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-units-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="min-w-0">
            <p className="caption-3 text-accent-strong">Customer AC Units &amp; Services</p>
            <h2 id="customer-units-modal-title" className="mt-1 truncate heading-6 text-fg">
              {customer.full_name}
            </h2>
            <p className="mt-0.5 caption-5 text-fg-muted">
              {customer.customer_code ? `${customer.customer_code} · ` : ""}
              {loading
                ? "Loading AC units & service history..."
                : `${units.length} AC ${units.length === 1 ? "unit" : "units"} · ${serviceLogs.length} ${serviceLogs.length === 1 ? "service" : "services"}`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {activeTab === "units" && !formOpen && (
              <button type="button" onClick={openNewUnitForm} className={buttonClasses("primary", "sm")}>
                <Plus aria-hidden="true" className="size-4" />
                <span>Add AC Unit</span>
              </button>
            )}
            <button
              type="button"
              aria-label="Close AC units modal"
              onClick={onClose}
              className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div role="tablist" aria-label="Customer records" className="flex shrink-0 gap-1 border-b border-border bg-surface-muted/30 px-6 pt-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "units"}
            onClick={() => setActiveTab("units")}
            className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 py-2 body-6 font-semibold transition-colors ${
              activeTab === "units"
                ? "border-primary text-fg"
                : "border-transparent text-fg-muted hover:text-fg"
            }`}
          >
            <Snowflake aria-hidden="true" className="size-4 text-accent-strong" />
            <span>AC Units ({units.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "services"}
            onClick={() => {
              setActiveTab("services");
              setFormOpen(false);
            }}
            className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 py-2 body-6 font-semibold transition-colors ${
              activeTab === "services"
                ? "border-primary text-fg"
                : "border-transparent text-fg-muted hover:text-fg"
            }`}
          >
            <ClipboardList aria-hidden="true" className="size-4 text-accent-strong" />
            <span>Services Done ({serviceLogs.length})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          {feedback && (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 body-6 ${
                feedback.type === "error"
                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                  : "border-success/40 bg-success/10 text-fg"
              }`}
            >
              <span className="flex items-center gap-2">
                {feedback.type === "error" ? (
                  <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
                ) : (
                  <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
                )}
                <span>{feedback.message}</span>
              </span>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setFeedback(null)}
                className="inline-flex size-8 items-center justify-center rounded-lg text-fg-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          )}

          {/* Inline Add / Edit Form */}
          {formOpen && (
            <form
              onSubmit={handleSaveUnit}
              className="flex flex-col gap-4 rounded-xl border border-border bg-surface-muted/40 p-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <h3 className="title-3 font-semibold text-fg">
                  {editingUnitId ? "Edit AC Unit" : "Register New AC Unit"}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="caption-5 font-medium text-fg-muted hover:text-fg"
                >
                  Cancel
                </button>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="modal-unit-brand" className="title-4 text-fg">
                    Brand <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="modal-unit-brand"
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. Daikin, Carrier, Panasonic, LG"
                    className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                  {fieldErrors.brand && <p className="caption-5 text-destructive">{fieldErrors.brand}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="modal-unit-model" className="title-4 text-fg">
                    Model
                  </label>
                  <input
                    id="modal-unit-model"
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="e.g. FTKC35TVM"
                    className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>

                <Combobox
                  label="Unit Type"
                  allLabel="Split Type"
                  options={UNIT_TYPE_OPTIONS}
                  value={UNIT_TYPE_LABELS[unitType]}
                  onChange={(label) => setUnitType(LABEL_TO_UNIT_TYPE[label] ?? "split")}
                  placeholder="Search unit type..."
                />

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="modal-unit-hp" className="title-4 text-fg">
                    Horsepower (HP)
                  </label>
                  <input
                    id="modal-unit-hp"
                    type="number"
                    step="0.25"
                    min="0.5"
                    max="20"
                    value={horsepower}
                    onChange={(e) => setHorsepower(e.target.value)}
                    placeholder="e.g. 1.5"
                    className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg tabular-nums"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="modal-unit-room" className="title-4 text-fg">
                    Room / Location
                  </label>
                  <input
                    id="modal-unit-room"
                    type="text"
                    value={roomLocation}
                    onChange={(e) => setRoomLocation(e.target.value)}
                    placeholder="e.g. Master Bedroom, Main Lobby"
                    className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="modal-unit-serial" className="title-4 text-fg">
                    Serial Number
                  </label>
                  <input
                    id="modal-unit-serial"
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g. SN-2026-00142"
                    className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="modal-unit-install" className="title-4 text-fg">
                    Install Date
                  </label>
                  <input
                    id="modal-unit-install"
                    type="date"
                    value={installDate}
                    onChange={(e) => setInstallDate(e.target.value)}
                    className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                  />
                </div>

                <Combobox
                  label="Status"
                  allLabel="Active"
                  options={STATUS_OPTIONS}
                  value={STATUS_TO_LABEL[status]}
                  onChange={(label) => setStatus(LABEL_TO_STATUS[label] ?? "active")}
                  placeholder="Select status..."
                />

                <div className="flex items-center gap-2.5 sm:col-span-2">
                  <input
                    id="modal-unit-inverter"
                    type="checkbox"
                    checked={isInverter}
                    onChange={(e) => setIsInverter(e.target.checked)}
                    className="size-4 rounded border-border-strong"
                  />
                  <label htmlFor="modal-unit-inverter" className="body-6 font-medium text-fg">
                    Inverter AC unit
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={buttonClasses("primary", "sm")}>
                  {saving && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
                  <span>{editingUnitId ? "Save Changes" : "Register Unit"}</span>
                </button>
              </div>
            </form>
          )}

          {/* Units or Services Tab Content */}
          {activeTab === "units" ? (
            loading ? (
            <div className="flex flex-col gap-3" aria-label="Loading AC units">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted/60"
                />
              ))}
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-8 text-center"
            >
              <AlertCircle aria-hidden="true" className="size-7 text-destructive" />
              <p className="body-6 text-fg">{loadError}</p>
              <button type="button" onClick={() => void fetchData()} className={buttonClasses("primary", "sm")}>
                <RefreshCw aria-hidden="true" className="size-4" />
                <span>Retry</span>
              </button>
            </div>
          ) : units.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface-muted/30 p-10 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
                <Snowflake aria-hidden="true" className="size-6" />
              </span>
              <h3 className="title-2 text-fg">No AC units registered yet</h3>
              <p className="max-w-md body-6 text-fg-muted">
                Register {customer.full_name}&apos;s aircon units to track serial numbers, room locations,
                service history, and PMS schedules.
              </p>
              {!formOpen && (
                <button type="button" onClick={openNewUnitForm} className={buttonClasses("primary", "sm")}>
                  <Plus aria-hidden="true" className="size-4" />
                  <span>Register First AC Unit</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {units.map((unit) => (
                <article
                  key={unit.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs dark:shadow-none"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="title-3 font-semibold text-fg">
                          {unit.brand}
                          {unit.model ? ` ${unit.model}` : ""}
                        </h3>
                        <span className="rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-semibold text-fg">
                          {UNIT_TYPE_LABELS[unit.unit_type]}
                        </span>
                        {unit.horsepower !== null && (
                          <span className="rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-medium text-fg tabular-nums">
                            {unit.horsepower} HP
                          </span>
                        )}
                        {unit.is_inverter && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-accent/15 px-2 py-0.5 caption-5 font-semibold text-accent-strong">
                            <Zap aria-hidden="true" className="size-3" />
                            <span>Inverter</span>
                          </span>
                        )}
                      </div>
                      <p className="mt-1 caption-5 text-fg-muted">
                        {unit.serial_number ? `S/N: ${unit.serial_number}` : "No serial number"}
                        {unit.install_date ? ` · Installed ${formatDate(unit.install_date, timeZone)}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 caption-5 font-semibold ${
                          unit.status === "active"
                            ? "bg-success/15 text-success"
                            : "bg-surface-muted text-fg-muted"
                        }`}
                      >
                        {STATUS_TO_LABEL[unit.status]}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditUnitForm(unit)}
                        className={buttonClasses("secondary", "sm")}
                      >
                        <Edit3 aria-hidden="true" className="size-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2 border-t border-border pt-2.5 caption-5 text-fg-muted sm:grid-cols-3">
                    <span className="inline-flex items-center gap-1.5 text-fg">
                      <MapPin aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>{unit.room_location || "Room not specified"}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Wrench aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>
                        {unit.service_count} {unit.service_count === 1 ? "service" : "services"}
                        {unit.last_service_date
                          ? ` · Last ${formatDate(unit.last_service_date, timeZone)}`
                          : ""}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>
                        {unit.next_pms_date
                          ? `Next PMS: ${formatDate(unit.next_pms_date, timeZone)}`
                          : "No PMS scheduled"}
                      </span>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )
          ) : loading ? (
            <div className="flex flex-col gap-3" aria-label="Loading service history">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted/60"
                />
              ))}
            </div>
          ) : servicesError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-8 text-center"
            >
              <AlertCircle aria-hidden="true" className="size-7 text-destructive" />
              <p className="body-6 text-fg">{servicesError}</p>
              <button type="button" onClick={() => void fetchData()} className={buttonClasses("primary", "sm")}>
                <RefreshCw aria-hidden="true" className="size-4" />
                <span>Retry</span>
              </button>
            </div>
          ) : serviceLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface-muted/30 p-10 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
                <Wrench aria-hidden="true" className="size-6" />
              </span>
              <h3 className="title-2 text-fg">No services logged yet</h3>
              <p className="max-w-md body-6 text-fg-muted">
                No cleaning, repair, installation, or PMS records have been logged for{" "}
                {customer.full_name} yet.
              </p>
              <Link href={`${basePath}/${customer.id}`} className={buttonClasses("primary", "sm")}>
                <ExternalLink aria-hidden="true" className="size-4" />
                <span>Log Service in Full Registry</span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {serviceLogs.map((log) => (
                <article
                  key={log.id}
                  className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface p-4 shadow-xs dark:shadow-none"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="title-3 font-semibold text-fg">
                          {SERVICE_TYPE_LABELS[log.service_type] ?? log.service_type}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 caption-5 font-semibold ${
                            log.status === "completed"
                              ? "bg-success/15 text-success"
                              : log.status === "cancelled"
                                ? "bg-destructive/15 text-destructive"
                                : "bg-accent/15 text-accent-strong"
                          }`}
                        >
                          {SERVICE_STATUS_LABELS[log.status] ?? log.status}
                        </span>
                      </div>
                      <p className="mt-1 caption-5 text-fg-muted">
                        {formatDate(log.service_date, timeZone)}
                        {log.unit_brand
                          ? ` · ${log.unit_brand}${log.unit_model ? ` ${log.unit_model}` : ""}`
                          : ""}
                        {log.unit_room_location ? ` (${log.unit_room_location})` : ""}
                      </p>
                    </div>

                    {log.next_pms_due_date && (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-medium text-fg">
                        <Calendar aria-hidden="true" className="size-3.5 text-accent-strong" />
                        <span>Next PMS: {formatDate(log.next_pms_due_date, timeZone)}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-2.5 caption-5 text-fg-muted">
                    {log.technician_name && (
                      <span className="inline-flex items-center gap-1 text-fg">
                        <UserRound aria-hidden="true" className="size-3.5 text-accent-strong" />
                        <span>Tech: {log.technician_name}</span>
                      </span>
                    )}
                    {log.parts_used && <span>Parts: {log.parts_used}</span>}
                    {log.freon_type && (
                      <span>
                        Freon: {log.freon_type}
                        {log.freon_used_kg !== null ? ` (${log.freon_used_kg} kg)` : ""}
                      </span>
                    )}
                  </div>

                  {log.remarks && (
                    <p className="rounded-lg bg-surface-muted/50 px-3 py-2 body-6 text-fg">
                      {log.remarks}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-muted/30 px-6 py-3.5">
          <Link
            href={`${basePath}/${customer.id}`}
            className="inline-flex items-center gap-1.5 body-6 font-medium text-accent-strong hover:underline"
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            <span>Open full AC registry &amp; service history</span>
          </Link>
          <button type="button" onClick={onClose} className={buttonClasses("secondary", "sm")}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
