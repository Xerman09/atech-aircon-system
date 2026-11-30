"use client";

import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Edit3,
  Hash,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Snowflake,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { UnitServiceLogModal } from "@/components/UnitServiceLogModal";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import { formatDate } from "@/lib/format";
import { deleteCustomerUnitAction, saveCustomerUnitAction } from "@/lib/unit-actions";
import {
  UNIT_TYPE_LABELS,
  type CustomerUnit,
  type UnitFilters,
  type UnitStatus,
  type UnitTypeCode,
} from "@/lib/units";

const TYPE_OPTIONS: { code: UnitTypeCode; label: string }[] = [
  { code: "split", label: "Split Type" },
  { code: "window", label: "Window Type" },
  { code: "floor_mounted", label: "Floor Mounted" },
  { code: "cassette", label: "Cassette" },
  { code: "ducted", label: "Ducted" },
  { code: "portable", label: "Portable" },
  { code: "other", label: "Other" },
];

const LABEL_TO_TYPE = new Map(TYPE_OPTIONS.map((o) => [o.label, o.code]));
const TYPE_TO_LABEL = new Map(TYPE_OPTIONS.map((o) => [o.code, o.label]));
const STATUS_OPTIONS: UnitStatus[] = ["active", "inactive", "removed"];

function UnitStatusBadge({ status }: { status: UnitStatus }) {
  if (status === "active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-success">
        <CheckCircle2 aria-hidden="true" className="size-3.5" />
        <span>Active</span>
      </span>
    );
  }
  if (status === "inactive") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-warning">
        <span>Inactive</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-fg-muted">
      <X aria-hidden="true" className="size-3.5" />
      <span>Removed</span>
    </span>
  );
}

export interface CustomerUnitsViewProps {
  slug: string;
  customerId: number;
  basePath: string;
  units: CustomerUnit[];
  error: string | null;
  filters: UnitFilters;
  timeZone: string;
  canDelete: boolean;
}

export function CustomerUnitsView({
  slug,
  customerId,
  basePath,
  units,
  error,
  filters,
  timeZone,
  canDelete,
}: CustomerUnitsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const [busyId, setBusyId] = useState<number | null>(null);
  const isFirstRender = useRef(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | undefined>(undefined);
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [typeLabel, setTypeLabel] = useState("Split Type");
  const [hpInput, setHpInput] = useState("1.5");
  const [isInverter, setIsInverter] = useState(true);
  const [serialNumber, setSerialNumber] = useState("");
  const [roomLocation, setRoomLocation] = useState("");
  const [installDate, setInstallDate] = useState("");
  const [warrantyUntil, setWarrantyUntil] = useState("");
  const [unitStatus, setUnitStatus] = useState<UnitStatus>("active");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serviceTarget, setServiceTarget] = useState<CustomerUnit | null>(null);

  function buildUrl(next: Partial<UnitFilters>): string {
    const merged: UnitFilters = {
      q: next.q !== undefined ? next.q : (filters.q ?? ""),
      unit_type: next.unit_type !== undefined ? next.unit_type : (filters.unit_type ?? ""),
      status: next.status !== undefined ? next.status : (filters.status ?? ""),
    };
    const qs = new URLSearchParams();
    if (merged.q) qs.set("q", merged.q);
    if (merged.unit_type) qs.set("unit_type", merged.unit_type);
    if (merged.status) qs.set("status", merged.status);
    const str = qs.toString();
    return str ? `${basePath}?${str}` : basePath;
  }

  function applyFilters(next: Partial<UnitFilters>) {
    startTransition(() => {
      router.replace(buildUrl(next), { scroll: false });
    });
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (searchInput.trim() !== (filters.q ?? "")) {
        applyFilters({ q: searchInput.trim() });
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  function openNewModal() {
    setEditingId(undefined);
    setBrand("");
    setModel("");
    setTypeLabel("Split Type");
    setHpInput("1.5");
    setIsInverter(true);
    setSerialNumber("");
    setRoomLocation("");
    setInstallDate("");
    setWarrantyUntil("");
    setUnitStatus("active");
    setNotes("");
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(u: CustomerUnit) {
    setEditingId(u.id);
    setBrand(u.brand);
    setModel(u.model ?? "");
    setTypeLabel(TYPE_TO_LABEL.get(u.unit_type) ?? "Split Type");
    setHpInput(u.horsepower !== null ? String(u.horsepower) : "");
    setIsInverter(u.is_inverter);
    setSerialNumber(u.serial_number ?? "");
    setRoomLocation(u.room_location ?? "");
    setInstallDate(u.install_date ?? "");
    setWarrantyUntil(u.warranty_until ?? "");
    setUnitStatus(u.status);
    setNotes(u.notes ?? "");
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  async function handleSaveUnit(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    setFieldErrors({});

    if (!brand.trim()) {
      setFieldErrors({ brand: "Aircon brand is required." });
      return;
    }

    const parsedHp = hpInput.trim() === "" ? null : Number(hpInput.trim());
    if (parsedHp !== null && (!Number.isFinite(parsedHp) || parsedHp <= 0 || parsedHp > 99.99)) {
      setFieldErrors({ horsepower: "Enter a positive horsepower value (e.g. 1.5)." });
      return;
    }

    setSaving(true);
    const res = await saveCustomerUnitAction(slug, {
      id: editingId,
      customerId,
      brand: brand.trim(),
      model: model.trim() || null,
      unit_type: LABEL_TO_TYPE.get(typeLabel) ?? "split",
      horsepower: parsedHp,
      is_inverter: isInverter,
      serial_number: serialNumber.trim() || null,
      room_location: roomLocation.trim() || null,
      install_date: installDate || null,
      warranty_until: warrantyUntil || null,
      status: unitStatus,
      notes: notes.trim() || null,
    });
    setSaving(false);

    if (!res.ok || !res.unit) {
      setFieldErrors(res.fieldErrors);
      setModalError(res.error ?? "Unable to save AC unit.");
      return;
    }

    setModalOpen(false);
    setFeedback({
      type: "success",
      message: editingId
        ? `Updated ${res.unit.brand} ${res.unit.model ?? "unit"}.`
        : `Registered ${res.unit.brand} ${res.unit.model ?? "unit"} (${res.unit.room_location ?? "customer site"}).`,
    });
    startTransition(() => router.refresh());
  }

  async function handleDelete(u: CustomerUnit) {
    setFeedback(null);
    setBusyId(u.id);
    const res = await deleteCustomerUnitAction(slug, customerId, u.id);
    setBusyId(null);
    if (res.ok) {
      setFeedback({ type: "success", message: `Removed ${u.brand} ${u.model ?? "unit"}.` });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error ?? "Unable to remove AC unit." });
    }
  }

  const filterTypeLabel = filters.unit_type
    ? (TYPE_TO_LABEL.get(filters.unit_type as UnitTypeCode) ?? "")
    : "";
  const hasFilters = Boolean(filters.q || filters.unit_type || filters.status);

  return (
    <div className="flex flex-col gap-6">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-destructive/40 bg-surface text-destructive"
              : "border-success/40 bg-surface text-fg"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
            )}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedback(null)}
            className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:text-fg"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}

      {/* Search, Filters & Register AC Unit CTA */}
      <section aria-label="Filter AC units" className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
        <div className="grid gap-4 md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-end">
          <div className="flex flex-col gap-2">
            <label htmlFor="unit-search" className="title-4 text-fg">
              Search AC units
            </label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted" />
              <input
                id="unit-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Brand, model, serial number, or room"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-10 pl-10 text-base text-fg placeholder:text-fg-muted"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput("");
                    applyFilters({ q: "" });
                  }}
                  className="absolute top-1/2 right-0.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted hover:text-fg"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
            </div>
          </div>

          <Combobox
            label="Unit Type"
            allLabel="All unit types"
            options={TYPE_OPTIONS.map((o) => o.label)}
            value={filterTypeLabel}
            onChange={(v) => {
              const code = v ? (LABEL_TO_TYPE.get(v) ?? "") : "";
              applyFilters({ unit_type: code });
            }}
          />

          <Combobox
            label="Unit Status"
            allLabel="All statuses"
            options={STATUS_OPTIONS}
            value={filters.status ?? ""}
            onChange={(v) => applyFilters({ status: v })}
          />

          <button type="button" onClick={openNewModal} className={buttonClasses("primary", "md")}>
            <Plus aria-hidden="true" className="size-4" />
            <span>Register AC Unit</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <p className="body-6 text-fg-muted tabular-nums">
            {isPending ? "Refreshing units..." : `${units.length} registered AC ${units.length === 1 ? "unit" : "units"}`}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                applyFilters({ q: "", unit_type: "", status: "" });
              }}
              className={buttonClasses("ghost", "sm")}
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Unit List */}
      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-10 text-center"
        >
          <AlertCircle aria-hidden="true" className="size-8 text-destructive" />
          <p className="title-3 text-fg">{error}</p>
          <button
            type="button"
            onClick={() => startTransition(() => router.refresh())}
            className={buttonClasses("primary", "sm")}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : units.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface p-12 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
            <Snowflake aria-hidden="true" className="size-6" />
          </span>
          <h2 className="title-2 text-fg">No AC units registered yet</h2>
          <p className="max-w-md body-6 text-fg-muted">
            {hasFilters
              ? "No units match your active search or filters."
              : "Register each aircon unit installed at this customer's location to track serial numbers, room locations, warranties, and preventive maintenance schedules."}
          </p>
          <button type="button" onClick={openNewModal} className={buttonClasses("primary", "sm")}>
            <Plus aria-hidden="true" className="size-4" />
            <span>Register first AC unit</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {units.map((u) => {
            const rowBusy = busyId === u.id;
            return (
              <article
                key={u.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="title-2 font-semibold text-fg">
                          {u.brand} {u.model ?? ""}
                        </h3>
                        {u.is_inverter && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-semibold text-success">
                            <Sparkles aria-hidden="true" className="size-3" />
                            <span>Inverter</span>
                          </span>
                        )}
                      </div>
                      <p className="mt-1 caption-5 text-fg-muted">
                        {UNIT_TYPE_LABELS[u.unit_type] ?? u.unit_type}
                        {u.horsepower !== null ? ` • ${u.horsepower} HP` : ""}
                      </p>
                    </div>
                    <UnitStatusBadge status={u.status} />
                  </div>

                  <div className="grid gap-2 border-y border-border py-3 body-6 sm:grid-cols-2">
                    <div className="flex items-center gap-1.5 text-fg">
                      <MapPin aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                      <span>{u.room_location || "Room not specified"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-fg-muted tabular-nums">
                      <Hash aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                      <span>{u.serial_number || "No serial number"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-fg-muted tabular-nums">
                      <Calendar aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                      <span>
                        {u.install_date
                          ? `Installed ${formatDate(u.install_date, timeZone)}`
                          : "Install date not set"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-fg-muted tabular-nums">
                      <Calendar aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                      <span>
                        {u.warranty_until
                          ? `Warranty until ${formatDate(u.warranty_until, timeZone)}`
                          : "No warranty date"}
                      </span>
                    </div>
                  </div>

                  {u.notes && <p className="caption-5 text-fg-muted">{u.notes}</p>}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-col caption-5 text-fg-muted tabular-nums">
                    <span>
                      {u.service_count} logged {u.service_count === 1 ? "service" : "services"}
                    </span>
                    {u.next_pms_date && (
                      <span className="font-semibold text-accent-strong">
                        Next PMS: {formatDate(u.next_pms_date, timeZone)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => setServiceTarget(u)}
                      className={buttonClasses("primary", "sm")}
                    >
                      <Wrench aria-hidden="true" className="size-4" />
                      <span>Log Service</span>
                    </button>
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => openEditModal(u)}
                      className={buttonClasses("secondary", "sm")}
                    >
                      <Edit3 aria-hidden="true" className="size-4" />
                      <span>Edit Unit</span>
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={rowBusy}
                        aria-label={`Remove ${u.brand} ${u.model ?? "unit"}`}
                        onClick={() => handleDelete(u)}
                        className="inline-flex size-11 items-center justify-center rounded-lg border border-border-strong bg-surface text-destructive hover:bg-surface-muted disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Register / Edit AC Unit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unit-modal-title"
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[var(--overlay)] p-4"
        >
          <div className="my-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="caption-3 text-accent-strong">AC Unit Registry</p>
                <h2 id="unit-modal-title" className="mt-1 heading-6 text-fg">
                  {editingId ? "Edit AC Unit" : "Register New AC Unit"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-surface-muted p-3.5 body-6 text-destructive"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveUnit} noValidate className="mt-5 flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="unit-brand" className="title-4 text-fg">
                    Brand <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="unit-brand"
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Daikin / Carrier / Panasonic"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                  {fieldErrors.brand && (
                    <span className="caption-5 text-destructive">{fieldErrors.brand}</span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="unit-model" className="title-4 text-fg">
                    Model Number
                  </label>
                  <input
                    id="unit-model"
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="FTKC35TVM"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                </div>

                <Combobox
                  label="Unit Type"
                  allLabel="Select unit type"
                  options={TYPE_OPTIONS.map((o) => o.label)}
                  value={typeLabel}
                  onChange={(v) => {
                    if (v) setTypeLabel(v);
                  }}
                />

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="unit-hp" className="title-4 text-fg">
                    Horsepower (HP)
                  </label>
                  <input
                    id="unit-hp"
                    type="number"
                    min="0.1"
                    max="99.99"
                    step="0.05"
                    value={hpInput}
                    onChange={(e) => setHpInput(e.target.value)}
                    placeholder="1.5"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg tabular-nums"
                  />
                  {fieldErrors.horsepower && (
                    <span className="caption-5 text-destructive">{fieldErrors.horsepower}</span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="unit-serial" className="title-4 text-fg">
                    Serial Number
                  </label>
                  <input
                    id="unit-serial"
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="SN-2026-00918"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="unit-room" className="title-4 text-fg">
                    Room / Location
                  </label>
                  <input
                    id="unit-room"
                    type="text"
                    value={roomLocation}
                    onChange={(e) => setRoomLocation(e.target.value)}
                    placeholder="Master Bedroom / Server Room"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="unit-install-date" className="title-4 text-fg">
                    Install Date
                  </label>
                  <input
                    id="unit-install-date"
                    type="date"
                    value={installDate}
                    onChange={(e) => setInstallDate(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="unit-warranty-date" className="title-4 text-fg">
                    Warranty Until
                  </label>
                  <input
                    id="unit-warranty-date"
                    type="date"
                    value={warrantyUntil}
                    onChange={(e) => setWarrantyUntil(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                </div>

                <Combobox
                  label="Operational Status"
                  allLabel="Select status"
                  options={STATUS_OPTIONS}
                  value={unitStatus}
                  onChange={(v) => {
                    if (v) setUnitStatus(v as UnitStatus);
                  }}
                />

                <div className="flex items-end">
                  <label className="inline-flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border-strong bg-surface px-4 py-2 body-6 text-fg">
                    <input
                      type="checkbox"
                      checked={isInverter}
                      onChange={(e) => setIsInverter(e.target.checked)}
                      className="size-4 accent-[var(--primary)]"
                    />
                    <span>Inverter unit</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="unit-notes" className="title-4 text-fg">
                  Technician Notes (optional)
                </label>
                <textarea
                  id="unit-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Condenser mounted on 3rd floor ledge; uses R32 refrigerant."
                  className="w-full rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-base text-fg"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={buttonClasses("secondary", "md")}
                >
                  Cancel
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
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingId ? "Save unit changes" : "Register unit"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {serviceTarget && (
        <UnitServiceLogModal
          slug={slug}
          customerId={customerId}
          unit={serviceTarget}
          timeZone={timeZone}
          onClose={() => setServiceTarget(null)}
          onSaved={(message) => {
            setServiceTarget(null);
            setFeedback({ type: "success", message });
            startTransition(() => router.refresh());
          }}
        />
      )}
    </div>
  );
}
