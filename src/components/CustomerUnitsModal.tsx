"use client";

import {
  AlertCircle,
  ArrowRightLeft,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Edit3,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Snowflake,
  Sparkles,
  Trash2,
  UserRound,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { QuotationPrintPreview } from "@/components/QuotationPrintPreview";
import { ServiceReportPrintPreview } from "@/components/ServiceReportPrintPreview";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Combobox } from "@/components/ui/Combobox";
import type { TenantCustomer } from "@/lib/crm";
import { formatDate, formatMoney, todayInTimeZone } from "@/lib/format";
import {
  convertQuotationToInvoiceAction,
  loadCustomerQuotationsAction,
  saveQuotationAction,
  uploadQuotationAttachmentAction,
} from "@/lib/quotation-actions";
import {
  AC_MAINTENANCE_QUOTE_TEMPLATE,
  AC_REPAIR_QUOTE_TEMPLATE,
  QUOTATION_STATUS_LABELS,
  type QuotationType,
  type TenantQuotation,
} from "@/lib/quotations";
import { createUnitServiceLogAction, loadCustomerServiceLogsAction } from "@/lib/service-actions";
import {
  SERVICE_TYPE_LABELS,
  type ServiceLog,
  type ServiceLogStatus,
  type ServiceLogType,
} from "@/lib/services";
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

const SERVICE_TYPE_ENTRIES: [ServiceLogType, string][] = [
  ["cleaning", "General Cleaning"],
  ["pms", "Preventive Maintenance (PMS)"],
  ["installation", "Installation"],
  ["repair", "Repair / Troubleshooting"],
  ["freon_charging", "Freon Charging"],
  ["inspection", "Inspection / Checkup"],
  ["dismantling", "Dismantling / Pullout"],
  ["other", "Other Service"],
];
const SERVICE_TYPE_OPTIONS = SERVICE_TYPE_ENTRIES.map(([, label]) => label);
const LABEL_TO_SERVICE_TYPE = Object.fromEntries(
  SERVICE_TYPE_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, ServiceLogType>;

const SERVICE_STATUS_ENTRIES: [ServiceLogStatus, string][] = [
  ["completed", "Completed"],
  ["scheduled", "Scheduled"],
  ["in_progress", "In Progress"],
  ["cancelled", "Cancelled"],
];
const SERVICE_STATUS_OPTIONS = SERVICE_STATUS_ENTRIES.map(([, label]) => label);
const LABEL_TO_SERVICE_STATUS = Object.fromEntries(
  SERVICE_STATUS_ENTRIES.map(([k, v]) => [v, k]),
) as Record<string, ServiceLogStatus>;
const SERVICE_STATUS_LABELS: Record<ServiceLogStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export interface CustomerUnitsModalProps {
  slug: string;
  basePath: string;
  customer: TenantCustomer;
  timeZone: string;
  businessName?: string;
  defaultSignatoryName?: string;
  currency?: string;
  onClose: () => void;
  onUnitsChanged: () => void;
}

export function CustomerUnitsModal({
  slug,
  basePath,
  customer,
  timeZone,
  businessName = "Aircon Shop",
  defaultSignatoryName = "",
  currency = "PHP",
  onClose,
  onUnitsChanged,
}: CustomerUnitsModalProps) {
  const todayIso = todayInTimeZone(timeZone);
  const [activeTab, setActiveTab] = useState<"units" | "services" | "quotations">("units");
  const [units, setUnits] = useState<CustomerUnit[]>([]);
  const [serviceLogs, setServiceLogs] = useState<ServiceLog[]>([]);
  const [quotations, setQuotations] = useState<TenantQuotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [quotationsError, setQuotationsError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [previewQuote, setPreviewQuote] = useState<TenantQuotation | null>(null);
  const [previewServiceLog, setPreviewServiceLog] = useState<ServiceLog | null>(null);

  // Inline Add / Edit AC Unit form
  const [unitFormOpen, setUnitFormOpen] = useState(false);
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

  // Inline Log Service form
  const [serviceFormOpen, setServiceFormOpen] = useState(false);
  const [serviceUnitId, setServiceUnitId] = useState<number | null>(null);
  const [serviceDate, setServiceDate] = useState(todayIso);
  const [serviceType, setServiceType] = useState<ServiceLogType>("cleaning");
  const [serviceStatus, setServiceStatus] = useState<ServiceLogStatus>("completed");
  const [technicianName, setTechnicianName] = useState(defaultSignatoryName);
  const [partsUsed, setPartsUsed] = useState("");
  const [freonType, setFreonType] = useState("");
  const [freonKg, setFreonKg] = useState("");
  const [nextPmsDate, setNextPmsDate] = useState("");
  const [serviceRemarks, setServiceRemarks] = useState("");

  // Inline Create Quotation form
  const [quoteFormOpen, setQuoteFormOpen] = useState(false);
  const [quoteType, setQuoteType] = useState<QuotationType>("maintenance");
  const [quoteDate, setQuoteDate] = useState(todayIso);
  const [quoteValidUntil, setQuoteValidUntil] = useState(() => addDaysIso(todayIso, 15));
  const [quoteSubject, setQuoteSubject] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.subject);
  const [quoteIntro, setQuoteIntro] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.intro_text);
  const [quoteRateHeading, setQuoteRateHeading] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.rate_section_title);
  const [quoteItems, setQuoteItems] = useState(
    AC_MAINTENANCE_QUOTE_TEMPLATE.items.map((it) => ({
      description: it.description,
      quantity: String(it.quantity),
      unit_price: String(it.unit_price),
    })),
  );
  const [quoteServiceRates, setQuoteServiceRates] = useState(
    AC_MAINTENANCE_QUOTE_TEMPLATE.service_rates.map((r) => ({
      description: r.description,
      unit_label: r.unit_label,
      unit_rate: String(r.unit_rate),
    })),
  );
  const [quoteInclusions, setQuoteInclusions] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.inclusions.join("\n"));
  const [quoteTerms, setQuoteTerms] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.terms.join("\n"));
  const [quoteSignatory, setQuoteSignatory] = useState(defaultSignatoryName);
  const [quoteSignatoryTitle, setQuoteSignatoryTitle] = useState(AC_MAINTENANCE_QUOTE_TEMPLATE.signatory_title);
  const [quotePhotos, setQuotePhotos] = useState<File[]>([]);
  const [quotePhotoCaption, setQuotePhotoCaption] = useState("");

  const customerAddress = useMemo(
    () =>
      [customer.address_line, customer.barangay, customer.city, customer.province]
        .filter(Boolean)
        .join(", "),
    [customer],
  );

  const unitLabelMap = useMemo(() => {
    const entries = units.map((u) => {
      const label = `${u.brand}${u.model ? ` ${u.model}` : ""}${u.room_location ? ` — ${u.room_location}` : ""} (#${u.id})`;
      return [u.id, label] as const;
    });
    return {
      options: entries.map(([, l]) => l),
      idToLabel: new Map(entries),
      labelToId: new Map(entries.map(([id, l]) => [l, id])),
    };
  }, [units]);

  const quoteDraftTotal = useMemo(
    () =>
      quoteItems.reduce(
        (sum, it) => sum + Math.max(0, Number(it.quantity) || 0) * Math.max(0, Number(it.unit_price) || 0),
        0,
      ),
    [quoteItems],
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setServicesError(null);
    setQuotationsError(null);
    const [unitsRes, logsRes, quotesRes] = await Promise.all([
      loadCustomerUnitsAction(slug, customer.id),
      loadCustomerServiceLogsAction(slug, customer.id),
      loadCustomerQuotationsAction(slug, customer.id),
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
    if (!quotesRes.ok) {
      setQuotationsError(quotesRes.error ?? "Unable to load quotations for this customer.");
    } else {
      setQuotations(quotesRes.quotations);
    }
  }, [slug, customer.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch customer units, services, and quotations when modal opens
    void fetchData();
  }, [fetchData]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !previewQuote) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, previewQuote]);

  function closeAllForms() {
    setUnitFormOpen(false);
    setServiceFormOpen(false);
    setQuoteFormOpen(false);
    setFieldErrors({});
  }

  function openNewUnitForm() {
    closeAllForms();
    setActiveTab("units");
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
    setFeedback(null);
    setUnitFormOpen(true);
  }

  function openEditUnitForm(unit: CustomerUnit) {
    closeAllForms();
    setActiveTab("units");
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
    setFeedback(null);
    setUnitFormOpen(true);
  }

  function openNewServiceForm(preselectUnitId?: number) {
    closeAllForms();
    setActiveTab("services");
    setServiceUnitId(preselectUnitId ?? units[0]?.id ?? null);
    setServiceDate(todayIso);
    setServiceType("cleaning");
    setServiceStatus("completed");
    setTechnicianName(defaultSignatoryName);
    setPartsUsed("");
    setFreonType("");
    setFreonKg("");
    setNextPmsDate(addDaysIso(todayIso, 90));
    setServiceRemarks("");
    setFeedback(null);
    setServiceFormOpen(true);
  }

  function applyQuoteTemplate(kind: "maintenance" | "repair") {
    const tpl = kind === "repair" ? AC_REPAIR_QUOTE_TEMPLATE : AC_MAINTENANCE_QUOTE_TEMPLATE;
    setQuoteType(tpl.quotation_type);
    setQuoteSubject(tpl.subject);
    setQuoteIntro(tpl.intro_text);
    setQuoteRateHeading(tpl.rate_section_title);
    setQuoteItems(
      tpl.items.map((it) => ({
        description: it.description,
        quantity: String(it.quantity),
        unit_price: String(it.unit_price),
      })),
    );
    setQuoteServiceRates(
      tpl.service_rates.map((r) => ({
        description: r.description,
        unit_label: r.unit_label,
        unit_rate: String(r.unit_rate),
      })),
    );
    setQuoteInclusions(tpl.inclusions.join("\n"));
    setQuoteTerms(tpl.terms.join("\n"));
    setQuoteSignatoryTitle(tpl.signatory_title);
  }

  function openNewQuoteForm(kind: "maintenance" | "repair" = "maintenance") {
    closeAllForms();
    setActiveTab("quotations");
    setQuoteDate(todayIso);
    setQuoteValidUntil(addDaysIso(todayIso, 15));
    applyQuoteTemplate(kind);
    setQuoteSignatory(defaultSignatoryName);
    setQuotePhotos([]);
    setQuotePhotoCaption("");
    setFeedback(null);
    setQuoteFormOpen(true);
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

    setUnitFormOpen(false);
    setFeedback({
      type: "success",
      message: editingUnitId
        ? `Updated ${res.unit.brand} ${res.unit.model ?? ""} AC unit.`
        : `Registered ${res.unit.brand} ${res.unit.model ?? ""} AC unit.`,
    });
    await fetchData();
    onUnitsChanged();
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    if (!serviceUnitId) {
      setFeedback({ type: "error", message: "Please select an AC unit first (or register one in the AC Units tab)." });
      return;
    }
    setSaving(true);
    setFieldErrors({});
    setFeedback(null);

    const parsedFreon = freonKg.trim() === "" ? null : Number(freonKg);
    const res = await createUnitServiceLogAction(slug, {
      customerId: customer.id,
      unitId: serviceUnitId,
      service_date: serviceDate,
      service_type: serviceType,
      status: serviceStatus,
      technician_name: technicianName.trim() || null,
      parts_used: partsUsed.trim() || null,
      freon_type: freonType.trim() || null,
      freon_used_kg: parsedFreon !== null && Number.isFinite(parsedFreon) ? parsedFreon : null,
      remarks: serviceRemarks.trim() || null,
      next_pms_due_date: nextPmsDate || null,
    });

    setSaving(false);
    if (!res.ok || !res.log) {
      setFieldErrors(res.fieldErrors);
      setFeedback({ type: "error", message: res.error ?? "Unable to log service entry." });
      return;
    }

    setServiceFormOpen(false);
    setFeedback({
      type: "success",
      message: `Logged ${SERVICE_TYPE_LABELS[res.log.service_type]} for ${customer.full_name}.`,
    });
    await fetchData();
    onUnitsChanged();
  }

  async function handleSaveQuotation(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setFeedback(null);

    const parsedItems = quoteItems
      .map((it) => ({
        description: it.description.trim(),
        quantity: Number(it.quantity) || 0,
        unit_price: Number(it.unit_price) || 0,
      }))
      .filter((it) => it.description !== "");

    const parsedRates = quoteServiceRates
      .map((r) => ({
        description: r.description.trim(),
        unit_label: r.unit_label.trim() || "Per Unit",
        unit_rate: Number(r.unit_rate) || 0,
      }))
      .filter((r) => r.description !== "");

    const res = await saveQuotationAction(slug, {
      customer_id: customer.id,
      quote_date: quoteDate,
      valid_until: quoteValidUntil || null,
      status: "draft",
      quotation_type: quoteType,
      client_name: customer.company_name || customer.full_name,
      client_address: customerAddress || null,
      subject: quoteSubject.trim(),
      intro_text: quoteIntro.trim() || null,
      rate_section_title: quoteRateHeading.trim() || "CLEANING RATE",
      items: parsedItems,
      service_rates: parsedRates,
      inclusions: quoteInclusions
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      terms: quoteTerms
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      signatory_name: quoteSignatory.trim() || null,
      signatory_title: quoteSignatoryTitle.trim() || null,
    });

    if (!res.ok || !res.quotation) {
      setSaving(false);
      setFieldErrors(res.fieldErrors);
      setFeedback({ type: "error", message: res.error ?? "Unable to create quotation." });
      return;
    }

    let latestQuote = res.quotation;
    for (const file of quotePhotos) {
      const fd = new FormData();
      fd.append("photo", file);
      if (quotePhotoCaption.trim()) {
        fd.append("caption", quotePhotoCaption.trim());
      }
      const up = await uploadQuotationAttachmentAction(slug, latestQuote.id, fd);
      if (up.ok && up.quotation) {
        latestQuote = up.quotation;
      }
    }

    setSaving(false);
    setQuoteFormOpen(false);
    setFeedback({
      type: "success",
      message: `Created quotation ${latestQuote.quote_number} (${formatMoney(latestQuote.total_amount, currency)}).`,
    });
    setPreviewQuote(latestQuote);
    await fetchData();
    onUnitsChanged();
  }

  async function handleConvertQuote(q: TenantQuotation) {
    setSaving(true);
    setFeedback(null);
    const res = await convertQuotationToInvoiceAction(slug, q.id);
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "error", message: res.error ?? "Unable to convert quotation to invoice." });
      return;
    }
    setFeedback({
      type: "success",
      message: `Converted ${q.quote_number} into a draft invoice.`,
    });
    await fetchData();
    onUnitsChanged();
  }

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-units-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-xs"
      >
        <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
          {/* Header */}
          <div className="flex shrink-0 flex-wrap items-start justify-between gap-4 border-b border-border px-6 py-4">
            <div className="min-w-0">
              <p className="caption-3 text-accent-strong">Customer Workspace</p>
              <h2 id="customer-units-modal-title" className="mt-1 truncate heading-6 text-fg">
                {customer.full_name}
              </h2>
              <p className="mt-0.5 caption-5 text-fg-muted">
                {customer.customer_code ? `${customer.customer_code} · ` : ""}
                {loading
                  ? "Loading units, services & quotations..."
                  : `${units.length} AC ${units.length === 1 ? "unit" : "units"} · ${serviceLogs.length} ${serviceLogs.length === 1 ? "service" : "services"} · ${quotations.length} ${quotations.length === 1 ? "quotation" : "quotations"}`}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {activeTab === "units" && !unitFormOpen && (
                <button type="button" onClick={openNewUnitForm} className={buttonClasses("primary", "sm")}>
                  <Plus aria-hidden="true" className="size-4" />
                  <span>Add AC Unit</span>
                </button>
              )}
              {activeTab === "services" && !serviceFormOpen && (
                <button
                  type="button"
                  onClick={() => openNewServiceForm()}
                  disabled={units.length === 0}
                  className={buttonClasses("primary", "sm", "disabled:opacity-50")}
                >
                  <Plus aria-hidden="true" className="size-4" />
                  <span>Log Service</span>
                </button>
              )}
              {activeTab === "quotations" && !quoteFormOpen && (
                <button type="button" onClick={() => openNewQuoteForm("maintenance")} className={buttonClasses("primary", "sm")}>
                  <Plus aria-hidden="true" className="size-4" />
                  <span>Create Quotation</span>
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
          <div
            role="tablist"
            aria-label="Customer records"
            className="flex shrink-0 flex-wrap gap-1 border-b border-border bg-surface-muted/30 px-6 pt-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "units"}
              onClick={() => {
                setActiveTab("units");
                setServiceFormOpen(false);
                setQuoteFormOpen(false);
              }}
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
                setUnitFormOpen(false);
                setQuoteFormOpen(false);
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
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "quotations"}
              onClick={() => {
                setActiveTab("quotations");
                setUnitFormOpen(false);
                setServiceFormOpen(false);
              }}
              className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 py-2 body-6 font-semibold transition-colors ${
                activeTab === "quotations"
                  ? "border-primary text-fg"
                  : "border-transparent text-fg-muted hover:text-fg"
              }`}
            >
              <FileText aria-hidden="true" className="size-4 text-accent-strong" />
              <span>Quotations ({quotations.length})</span>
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

            {/* Inline Add / Edit AC Unit Form */}
            {activeTab === "units" && unitFormOpen && (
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
                    onClick={() => setUnitFormOpen(false)}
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
                    onClick={() => setUnitFormOpen(false)}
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

            {/* Inline Log Service Form */}
            {activeTab === "services" && serviceFormOpen && (
              <form
                onSubmit={handleSaveService}
                className="flex flex-col gap-4 rounded-xl border border-border bg-surface-muted/40 p-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <h3 className="title-3 font-semibold text-fg">Log Service for {customer.full_name}</h3>
                  <button
                    type="button"
                    onClick={() => setServiceFormOpen(false)}
                    className="caption-5 font-medium text-fg-muted hover:text-fg"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Combobox
                      label="AC Unit Serviced"
                      allLabel="Select AC unit"
                      options={unitLabelMap.options}
                      value={serviceUnitId ? (unitLabelMap.idToLabel.get(serviceUnitId) ?? "") : ""}
                      onChange={(label) =>
                        setServiceUnitId(label ? (unitLabelMap.labelToId.get(label) ?? null) : null)
                      }
                      placeholder="Choose unit..."
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="modal-svc-date" className="title-4 text-fg">
                      Service Date <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="modal-svc-date"
                      type="date"
                      required
                      value={serviceDate}
                      onChange={(e) => setServiceDate(e.target.value)}
                      className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>

                  <Combobox
                    label="Service Type"
                    allLabel="General Cleaning"
                    options={SERVICE_TYPE_OPTIONS}
                    value={SERVICE_TYPE_LABELS[serviceType]}
                    onChange={(label) => setServiceType(LABEL_TO_SERVICE_TYPE[label] ?? "cleaning")}
                    placeholder="Search service type..."
                  />

                  <Combobox
                    label="Status"
                    allLabel="Completed"
                    options={SERVICE_STATUS_OPTIONS}
                    value={SERVICE_STATUS_LABELS[serviceStatus]}
                    onChange={(label) => setServiceStatus(LABEL_TO_SERVICE_STATUS[label] ?? "completed")}
                    placeholder="Select status..."
                  />

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="modal-svc-tech" className="title-4 text-fg">
                      Technician Name
                    </label>
                    <input
                      id="modal-svc-tech"
                      type="text"
                      value={technicianName}
                      onChange={(e) => setTechnicianName(e.target.value)}
                      placeholder="e.g. Lester M. Fernandez"
                      className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="modal-svc-parts" className="title-4 text-fg">
                      Parts Used (Optional)
                    </label>
                    <input
                      id="modal-svc-parts"
                      type="text"
                      value={partsUsed}
                      onChange={(e) => setPartsUsed(e.target.value)}
                      placeholder="e.g. Capacitor 35uF, Drain hose"
                      className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="modal-svc-freon" className="title-4 text-fg">
                        Freon Type
                      </label>
                      <input
                        id="modal-svc-freon"
                        type="text"
                        value={freonType}
                        onChange={(e) => setFreonType(e.target.value)}
                        placeholder="R32 / R410A"
                        className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="modal-svc-kg" className="title-4 text-fg">
                        Freon (kg)
                      </label>
                      <input
                        id="modal-svc-kg"
                        type="number"
                        step="0.01"
                        min="0"
                        value={freonKg}
                        onChange={(e) => setFreonKg(e.target.value)}
                        placeholder="0.5"
                        className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="modal-svc-pms" className="title-4 text-fg">
                      Next PMS Due Date
                    </label>
                    <input
                      id="modal-svc-pms"
                      type="date"
                      value={nextPmsDate}
                      onChange={(e) => setNextPmsDate(e.target.value)}
                      className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label htmlFor="modal-svc-remarks" className="title-4 text-fg">
                      Work Performed / Remarks
                    </label>
                    <textarea
                      id="modal-svc-remarks"
                      rows={2}
                      value={serviceRemarks}
                      onChange={(e) => setServiceRemarks(e.target.value)}
                      placeholder="e.g. Cleaned evaporator & condenser coils, flushed drain line, checked amps and cooling."
                      className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setServiceFormOpen(false)}
                    className={buttonClasses("secondary", "sm")}
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className={buttonClasses("primary", "sm")}>
                    {saving && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
                    <span>Save Service Log</span>
                  </button>
                </div>
              </form>
            )}

            {/* Inline Create Quotation Form */}
            {activeTab === "quotations" && quoteFormOpen && (
              <form
                onSubmit={handleSaveQuotation}
                className="flex flex-col gap-4 rounded-xl border border-border bg-surface-muted/40 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h3 className="title-3 font-semibold text-fg">
                      New Quotation — {customer.company_name || customer.full_name}
                    </h3>
                    {customerAddress && (
                      <p className="caption-5 text-fg-muted">{customerAddress}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => applyQuoteTemplate("maintenance")}
                      className={buttonClasses(quoteType === "maintenance" ? "primary" : "secondary", "sm")}
                    >
                      <Sparkles aria-hidden="true" className="size-3.5" />
                      <span>Maintenance</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuoteTemplate("repair")}
                      className={buttonClasses(quoteType === "repair" ? "primary" : "secondary", "sm")}
                    >
                      <Wrench aria-hidden="true" className="size-3.5" />
                      <span>Repair</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuoteFormOpen(false)}
                      className="caption-5 font-medium text-fg-muted hover:text-fg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="modal-q-date" className="title-4 text-fg">
                      Quotation Date <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="modal-q-date"
                      type="date"
                      required
                      value={quoteDate}
                      onChange={(e) => setQuoteDate(e.target.value)}
                      className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="modal-q-valid" className="title-4 text-fg">
                      Valid Until
                    </label>
                    <input
                      id="modal-q-valid"
                      type="date"
                      value={quoteValidUntil}
                      onChange={(e) => setQuoteValidUntil(e.target.value)}
                      className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label htmlFor="modal-q-subject" className="title-4 text-fg">
                      Subject <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="modal-q-subject"
                      type="text"
                      required
                      value={quoteSubject}
                      onChange={(e) => setQuoteSubject(e.target.value)}
                      className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg"
                    />
                  </div>
                </div>

                {/* Cleaning / Rate Items */}
                <div className="rounded-lg border border-border bg-surface p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label="Quotation rate heading"
                      value={quoteRateHeading}
                      onChange={(e) => setQuoteRateHeading(e.target.value)}
                      className="rounded border border-border-strong bg-surface px-2 py-1 caption-3 font-bold text-fg uppercase"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setQuoteItems((prev) => [...prev, { description: "", quantity: "1", unit_price: "0" }])
                      }
                      className={buttonClasses("secondary", "sm")}
                    >
                      <Plus aria-hidden="true" className="size-3.5" />
                      <span>Add Row</span>
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {quoteItems.map((it, idx) => {
                      const amt = (Number(it.quantity) || 0) * (Number(it.unit_price) || 0);
                      return (
                        <div key={idx} className="grid gap-2 sm:grid-cols-[2fr_75px_110px_100px_auto] sm:items-center">
                          <input
                            type="text"
                            placeholder="Description"
                            value={it.description}
                            onChange={(e) =>
                              setQuoteItems((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)),
                              )
                            }
                            className="min-h-9 rounded-lg border border-border-strong bg-surface px-2.5 py-1 body-6 text-fg"
                          />
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={it.quantity}
                            onChange={(e) =>
                              setQuoteItems((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, quantity: e.target.value } : r)),
                              )
                            }
                            className="min-h-9 rounded-lg border border-border-strong bg-surface px-2 py-1 text-center body-6 tabular-nums text-fg"
                          />
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={it.unit_price}
                            onChange={(e) =>
                              setQuoteItems((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, unit_price: e.target.value } : r)),
                              )
                            }
                            className="min-h-9 rounded-lg border border-border-strong bg-surface px-2 py-1 text-right body-6 tabular-nums text-fg"
                          />
                          <span className="text-right body-6 font-semibold tabular-nums text-fg">
                            {formatMoney(amt, currency)}
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove quotation row ${idx + 1}`}
                            disabled={quoteItems.length <= 1}
                            onClick={() => setQuoteItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="inline-flex size-8 items-center justify-center rounded text-fg-muted hover:text-destructive disabled:opacity-30"
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2.5 flex items-center justify-end gap-2 border-t border-border pt-2">
                    <span className="caption-3 text-fg-muted">TOTAL</span>
                    <span className="title-2 font-bold tabular-nums text-fg">
                      {formatMoney(quoteDraftTotal, currency)}
                    </span>
                  </div>
                </div>

                {/* Inspection / Damage Photos */}
                <div className="grid gap-3 rounded-lg border border-border bg-surface p-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="modal-q-photos" className="inline-flex items-center gap-1.5 caption-5 font-semibold text-fg">
                      <Camera aria-hidden="true" className="size-3.5 text-accent-strong" />
                      <span>Inspection / Damage Photos (Optional)</span>
                    </label>
                    <input
                      id="modal-q-photos"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => setQuotePhotos(Array.from(e.target.files ?? []).slice(0, 6))}
                      className="min-h-10 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 caption-5 text-fg"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="modal-q-cap" className="caption-5 font-semibold text-fg">
                      Photo Caption (Optional)
                    </label>
                    <input
                      id="modal-q-cap"
                      type="text"
                      value={quotePhotoCaption}
                      onChange={(e) => setQuotePhotoCaption(e.target.value)}
                      placeholder="e.g. Damaged communication wire"
                      className="min-h-10 rounded-lg border border-border-strong bg-surface px-3 py-1.5 body-6 text-fg"
                    />
                  </div>
                </div>

                {/* Signatory */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="modal-q-sig" className="title-4 text-fg">
                      Signatory Name
                    </label>
                    <input
                      id="modal-q-sig"
                      type="text"
                      value={quoteSignatory}
                      onChange={(e) => setQuoteSignatory(e.target.value)}
                      placeholder="e.g. LESTER M. FERNANDEZ"
                      className="min-h-10 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-base text-fg"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="modal-q-title" className="title-4 text-fg">
                      Signatory Title
                    </label>
                    <input
                      id="modal-q-title"
                      type="text"
                      value={quoteSignatoryTitle}
                      onChange={(e) => setQuoteSignatoryTitle(e.target.value)}
                      placeholder="e.g. Head Aircon Technician"
                      className="min-h-10 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-base text-fg"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setQuoteFormOpen(false)}
                    className={buttonClasses("secondary", "sm")}
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className={buttonClasses("primary", "sm")}>
                    {saving && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
                    <span>Save &amp; Preview Quotation</span>
                  </button>
                </div>
              </form>
            )}

            {/* Tab Content */}
            {activeTab === "units" ? (
              loading ? (
                <div className="flex flex-col gap-3" aria-label="Loading AC units">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted/60" />
                  ))}
                </div>
              ) : loadError ? (
                <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-8 text-center">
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
                  {!unitFormOpen && (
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

                        <div className="flex flex-wrap items-center gap-2">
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
                            onClick={() => openNewServiceForm(unit.id)}
                            className={buttonClasses("secondary", "sm")}
                          >
                            <Wrench aria-hidden="true" className="size-3.5 text-accent-strong" />
                            <span>Log Service</span>
                          </button>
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
            ) : activeTab === "services" ? (
              loading ? (
                <div className="flex flex-col gap-3" aria-label="Loading service history">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted/60" />
                  ))}
                </div>
              ) : servicesError ? (
                <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-8 text-center">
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
                    {units.length === 0
                      ? "Register an AC unit first in the AC Units tab to log cleaning, repair, or PMS services."
                      : `Log cleaning, repair, installation, or PMS services performed for ${customer.full_name}.`}
                  </p>
                  {units.length > 0 && !serviceFormOpen && (
                    <button type="button" onClick={() => openNewServiceForm()} className={buttonClasses("primary", "sm")}>
                      <Plus aria-hidden="true" className="size-4" />
                      <span>Log First Service</span>
                    </button>
                  )}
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

                        <div className="flex flex-wrap items-center gap-2">
                          {log.next_pms_due_date && (
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-medium text-fg">
                              <Calendar aria-hidden="true" className="size-3.5 text-accent-strong" />
                              <span>Next PMS: {formatDate(log.next_pms_due_date, timeZone)}</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setPreviewServiceLog(log)}
                            className={buttonClasses("secondary", "sm")}
                          >
                            <Printer aria-hidden="true" className="size-3.5 text-accent-strong" />
                            <span>Service Report</span>
                          </button>
                        </div>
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
              )
            ) : loading ? (
              <div className="flex flex-col gap-3" aria-label="Loading quotations">
                {[1, 2].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted/60" />
                ))}
              </div>
            ) : quotationsError ? (
              <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-surface p-8 text-center">
                <AlertCircle aria-hidden="true" className="size-7 text-destructive" />
                <p className="body-6 text-fg">{quotationsError}</p>
                <button type="button" onClick={() => void fetchData()} className={buttonClasses("primary", "sm")}>
                  <RefreshCw aria-hidden="true" className="size-4" />
                  <span>Retry</span>
                </button>
              </div>
            ) : quotations.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface-muted/30 p-10 text-center">
                <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
                  <FileText aria-hidden="true" className="size-6" />
                </span>
                <h3 className="title-2 text-fg">No quotations yet</h3>
                <p className="max-w-md body-6 text-fg-muted">
                  Prepare a formal AC maintenance quotation for {customer.full_name} with cleaning rates,
                  service rates, inclusions, and printable PDF layout.
                </p>
                {!quoteFormOpen && (
                  <button type="button" onClick={() => openNewQuoteForm("maintenance")} className={buttonClasses("primary", "sm")}>
                    <Plus aria-hidden="true" className="size-4" />
                    <span>Create First Quotation</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {quotations.map((q) => (
                  <article
                    key={q.id}
                    className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface p-4 shadow-xs dark:shadow-none"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="title-3 font-semibold tabular-nums text-fg">
                            {q.quote_number}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 caption-5 font-semibold ${
                              q.status === "approved" || q.status === "converted"
                                ? "bg-success/15 text-success"
                                : q.status === "declined"
                                  ? "bg-destructive/15 text-destructive"
                                  : "bg-surface-muted text-fg"
                            }`}
                          >
                            {QUOTATION_STATUS_LABELS[q.status]}
                          </span>
                        </div>
                        <p className="mt-1 body-6 text-fg">{q.subject}</p>
                        <p className="caption-5 text-fg-muted">
                          {formatDate(q.quote_date, timeZone)} &middot; {q.items.length}{" "}
                          {q.items.length === 1 ? "line item" : "line items"}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <span className="title-2 font-bold tabular-nums text-fg">
                          {formatMoney(q.total_amount, q.currency || currency)}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewQuote(q)}
                            className={buttonClasses("secondary", "sm")}
                          >
                            <Printer aria-hidden="true" className="size-3.5 text-accent-strong" />
                            <span>Preview / Print</span>
                          </button>
                          {q.status !== "converted" && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleConvertQuote(q)}
                              className={buttonClasses("secondary", "sm")}
                            >
                              <ArrowRightLeft aria-hidden="true" className="size-3.5 text-accent-strong" />
                              <span>To Invoice</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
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

      {previewQuote && (
        <QuotationPrintPreview
          quotation={previewQuote}
          businessName={businessName}
          timezone={timeZone}
          onClose={() => setPreviewQuote(null)}
        />
      )}

      {previewServiceLog && (
        <ServiceReportPrintPreview
          log={previewServiceLog}
          businessName={businessName}
          customerAddress={customerAddress || null}
          unitHorsepower={
            units.find((u) => u.id === previewServiceLog.customer_unit_id)?.horsepower ?? null
          }
          timeZone={timeZone}
          onClose={() => setPreviewServiceLog(null)}
        />
      )}
    </>
  );
}
