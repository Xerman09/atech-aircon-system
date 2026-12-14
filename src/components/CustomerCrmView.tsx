"use client";

import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Edit3,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Snowflake,
  UserRound,
  Users,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CustomerUnitsModal } from "@/components/CustomerUnitsModal";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { PhAddressFields } from "@/components/ui/PhAddressFields";
import { Combobox } from "@/components/ui/Combobox";
import {
  buildNavigationUrl,
  type CustomerFilters,
  type PaginationMeta,
  type TenantCustomer,
} from "@/lib/crm";
import { saveCustomerAction } from "@/lib/crm-actions";
import { formatDate } from "@/lib/format";

const CustomerLocationMap = dynamic(() => import("@/components/CustomerLocationMap"), {
  ssr: false,
  loading: () => (
    <div
      aria-busy="true"
      className="skeleton flex h-64 w-full items-center justify-center rounded-xl border border-border body-6 text-fg-muted"
    >
      Loading OpenStreetMap...
    </div>
  ),
});

const GEOTAG_FILTER_OPTIONS = ["Geotagged only", "Missing coordinates"];

const PAYMENT_TERM_OPTIONS = [
  "Upon Completion / COD",
  "Net 7 Days",
  "Net 15 Days",
  "Net 30 Days",
  "Net 45 Days",
  "Net 60 Days",
  "50% Downpayment, 50% Upon Completion",
];

export interface CustomerCrmViewProps {
  slug: string;
  basePath: string;
  customers: TenantCustomer[];
  meta: PaginationMeta;
  error: string | null;
  filters: CustomerFilters;
  timeZone: string;
  businessName?: string;
  defaultSignatoryName?: string;
  currency?: string;
}

export function CustomerCrmView({
  slug,
  basePath,
  customers,
  meta,
  error,
  filters,
  timeZone,
  businessName = "Aircon Shop",
  defaultSignatoryName = "",
  currency = "PHP",
}: CustomerCrmViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const isFirstRender = useRef(true);

  // Modal state (null = closed; object = creating/editing)
  const [modalOpen, setModalOpen] = useState(false);
  const [unitsModalCustomer, setUnitsModalCustomer] = useState<TenantCustomer | null>(null);
  const [editingId, setEditingId] = useState<number | undefined>(undefined);
  const [customerType, setCustomerType] = useState<"person" | "company">("person");
  const [companyName, setCompanyName] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [barangay, setBarangay] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function buildUrl(next: Partial<CustomerFilters>): string {
    const merged: CustomerFilters = {
      q: next.q !== undefined ? next.q : (filters.q ?? ""),
      geotagged: next.geotagged !== undefined ? next.geotagged : (filters.geotagged ?? ""),
      page: next.page !== undefined ? next.page : 1,
    };
    const qs = new URLSearchParams();
    if (merged.q) qs.set("q", merged.q);
    if (merged.geotagged) qs.set("geotagged", merged.geotagged);
    if (merged.page && merged.page > 1) qs.set("page", String(merged.page));
    const str = qs.toString();
    return str ? `${basePath}?${str}` : basePath;
  }

  function applyFilters(next: Partial<CustomerFilters>) {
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
        applyFilters({ q: searchInput.trim(), page: 1 });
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
    setCustomerType("person");
    setCompanyName("");
    setFullName("");
    setPhone("");
    setEmail("");
    setAddressLine("");
    setBarangay("");
    setCity("");
    setProvince("");
    setLatInput("");
    setLngInput("");
    setNotes("");
    setPaymentTerms("Upon Completion / COD");
    setGpsStatus(null);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(c: TenantCustomer) {
    setEditingId(c.id);
    const isCompany = c.customer_type === "company" || Boolean(c.company_name);
    setCustomerType(isCompany ? "company" : "person");
    setCompanyName(c.company_name ?? "");
    setFullName(isCompany && c.company_name && c.full_name === c.company_name ? "" : c.full_name);
    setPhone(c.phone ?? "");
    setEmail(c.email ?? "");
    setAddressLine(c.address_line ?? "");
    setBarangay(c.barangay ?? "");
    setCity(c.city ?? "");
    setProvince(c.province ?? "");
    setLatInput(c.latitude !== null ? String(c.latitude) : "");
    setLngInput(c.longitude !== null ? String(c.longitude) : "");
    setNotes(c.notes ?? "");
    setPaymentTerms(c.payment_terms ?? "");
    setGpsStatus(null);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function handleGetCurrentLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("Geolocation is not supported by this browser.");
      return;
    }
    setGpsStatus("Acquiring GPS coordinates...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setLatInput(lat);
        setLngInput(lng);
        setGpsStatus(`Pinned current location (${lat}, ${lng}).`);
      },
      () => {
        setGpsStatus("Could not access GPS location. You can click the map or enter coordinates manually.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function handleSaveCustomer(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    setFieldErrors({});

    if (customerType === "company") {
      if (!companyName.trim()) {
        setFieldErrors({ company_name: "Company name is required." });
        return;
      }
    } else if (!fullName.trim()) {
      setFieldErrors({ full_name: "Customer full name is required." });
      return;
    }

    const parsedLat = latInput.trim() === "" ? null : Number(latInput.trim());
    const parsedLng = lngInput.trim() === "" ? null : Number(lngInput.trim());
    if (
      (parsedLat !== null && (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90)) ||
      (parsedLng !== null && (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180))
    ) {
      setModalError("Enter valid latitude (-90 to 90) and longitude (-180 to 180) coordinates.");
      return;
    }
    if ((parsedLat === null) !== (parsedLng === null)) {
      setModalError("Provide both latitude and longitude together, or clear both.");
      return;
    }

    setSaving(true);
    const res = await saveCustomerAction(slug, {
      id: editingId,
      customer_type: customerType,
      company_name: customerType === "company" ? companyName.trim() : null,
      full_name: customerType === "company" ? (fullName.trim() || companyName.trim()) : fullName.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      address_line: addressLine.trim() || null,
      barangay: barangay.trim() || null,
      city: city.trim() || null,
      province: province.trim() || null,
      latitude: parsedLat,
      longitude: parsedLng,
      notes: notes.trim() || null,
      payment_terms: paymentTerms.trim() || null,
    });
    setSaving(false);

    if (!res.ok || !res.customer) {
      setFieldErrors(res.fieldErrors);
      setModalError(res.error ?? "Unable to save customer.");
      return;
    }

    setModalOpen(false);
    setFeedback({
      type: "success",
      message: editingId
        ? `Updated ${res.customer.full_name} (${res.customer.customer_code ?? ""}).`
        : `Registered ${res.customer.full_name} (${res.customer.customer_code ?? ""}).`,
    });
    startTransition(() => router.refresh());
  }

  const geotagLabel =
    filters.geotagged === "1"
      ? "Geotagged only"
      : filters.geotagged === "0"
        ? "Missing coordinates"
        : "";

  const parsedMapLat = latInput.trim() !== "" && Number.isFinite(Number(latInput)) ? Number(latInput) : null;
  const parsedMapLng = lngInput.trim() !== "" && Number.isFinite(Number(lngInput)) ? Number(lngInput) : null;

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

      {/* Search, Geotag Filter & Add Customer CTA */}
      <section aria-label="Filter customers" className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
        <div className="grid gap-4 md:grid-cols-[2fr_1fr_auto] md:items-end">
          <div className="flex flex-col gap-2">
            <label htmlFor="cust-search" className="title-4 text-fg">
              Search customers
            </label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted" />
              <input
                id="cust-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Name, code (CUST-0001), phone, city, or barangay"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-10 pl-10 text-base text-fg placeholder:text-fg-muted"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput("");
                    applyFilters({ q: "", page: 1 });
                  }}
                  className="absolute top-1/2 right-0.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted hover:text-fg"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
            </div>
          </div>

          <Combobox
            label="Geotag Status"
            allLabel="All customers"
            options={GEOTAG_FILTER_OPTIONS}
            value={geotagLabel}
            onChange={(v) => {
              const code = v === "Geotagged only" ? "1" : v === "Missing coordinates" ? "0" : "";
              applyFilters({ geotagged: code, page: 1 });
            }}
          />

          <button type="button" onClick={openNewModal} className={buttonClasses("primary", "md")}>
            <Plus aria-hidden="true" className="size-4" />
            <span>Add Customer</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <p className="body-6 text-fg-muted tabular-nums">
            {isPending ? "Refreshing customers..." : `${meta.total} registered ${meta.total === 1 ? "customer" : "customers"}`}
          </p>
          {(filters.q || filters.geotagged) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                applyFilters({ q: "", geotagged: "", page: 1 });
              }}
              className={buttonClasses("ghost", "sm")}
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Customer List */}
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
      ) : customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface p-12 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
            <Users aria-hidden="true" className="size-6" />
          </span>
          <h2 className="title-2 text-fg">No customers found</h2>
          <p className="max-w-md body-6 text-fg-muted">
            Register a customer manually or convert a lead from your Web Inquiry Queue in one click.
          </p>
          <button type="button" onClick={openNewModal} className={buttonClasses("primary", "sm")}>
            <Plus aria-hidden="true" className="size-4" />
            <span>Add your first customer</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {customers.map((c) => {
            const hasGeo = c.latitude !== null && c.longitude !== null;
            const loc = [c.address_line, c.barangay, c.city, c.province].filter(Boolean).join(", ");
            return (
              <article
                key={c.id}
                className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="title-2 font-semibold text-fg">{c.full_name}</h3>
                      {c.customer_code && (
                        <span className="rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-semibold text-fg tabular-nums">
                          {c.customer_code}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 caption-5 text-fg-muted tabular-nums">
                      Added {c.created_at ? formatDate(c.created_at, timeZone) : "recently"} &middot;{" "}
                      {c.unit_count} registered AC {c.unit_count === 1 ? "unit" : "units"}
                      {c.payment_terms ? ` · Terms: ${c.payment_terms}` : ""}
                    </p>
                  </div>

                  {hasGeo ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-semibold text-success tabular-nums">
                      <MapPin aria-hidden="true" className="size-3.5" />
                      <span>
                        {c.latitude?.toFixed(4)}, {c.longitude?.toFixed(4)}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 caption-5 font-medium text-fg-muted">
                      <MapPin aria-hidden="true" className="size-3.5" />
                      <span>No map pin</span>
                    </span>
                  )}
                </div>

                <div className="grid gap-3 border-y border-border py-3 body-6 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <span className="caption-5 text-fg-muted">Contact</span>
                    {c.phone ? (
                      <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 font-medium text-accent-strong hover:underline">
                        <Phone aria-hidden="true" className="size-3.5" />
                        <span>{c.phone}</span>
                      </a>
                    ) : (
                      <span className="text-fg-muted">No phone</span>
                    )}
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 text-fg-muted hover:underline">
                        <Mail aria-hidden="true" className="size-3.5" />
                        <span className="truncate">{c.email}</span>
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="caption-5 text-fg-muted">Service Address</span>
                    <p className="text-fg">{loc || "No address on file"}</p>
                    {c.notes && <p className="caption-5 text-fg-muted">{c.notes}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setUnitsModalCustomer(c)}
                    className={buttonClasses("primary", "sm")}
                  >
                    <Snowflake aria-hidden="true" className="size-4" />
                    <span>Manage AC Units ({c.unit_count})</span>
                  </button>
                  {hasGeo && c.latitude !== null && c.longitude !== null && (
                    <a
                      href={buildNavigationUrl(c.latitude, c.longitude)}
                      target="_blank"
                      rel="noreferrer"
                      className={buttonClasses("secondary", "sm")}
                    >
                      <Navigation aria-hidden="true" className="size-4 text-accent-strong" />
                      <span>Navigate</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(c)}
                    className={buttonClasses("secondary", "sm")}
                  >
                    <Edit3 aria-hidden="true" className="size-4" />
                    <span>{hasGeo ? "Edit / Update Pin" : "Edit & Geotag"}</span>
                  </button>
                </div>
              </article>
            );
          })}

          {meta.total_pages > 1 && (
            <nav aria-label="Pagination" className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="body-6 text-fg-muted tabular-nums">
                Page {meta.page} of {meta.total_pages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1 || isPending}
                  onClick={() => applyFilters({ page: meta.page - 1 })}
                  className={buttonClasses("secondary", "sm", "disabled:opacity-50")}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.total_pages || isPending}
                  onClick={() => applyFilters({ page: meta.page + 1 })}
                  className={buttonClasses("secondary", "sm", "disabled:opacity-50")}
                >
                  <span>Next</span>
                  <ChevronRight aria-hidden="true" className="size-4" />
                </button>
              </div>
            </nav>
          )}
        </div>
      )}

      {/* Customer Registration & Geotagging Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-4">
              <div>
                <p className="caption-3 text-accent-strong">Customer CRM &amp; Geotagging</p>
                <h2 id="customer-modal-title" className="mt-1 heading-6 text-fg">
                  {editingId ? "Edit Customer & Map Pin" : "Register New Customer"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} noValidate className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                {modalError && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-surface-muted p-3.5 body-6 text-destructive"
                  >
                    <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="title-4 text-fg">Customer Type</span>
                  <div
                    role="group"
                    aria-label="Customer type"
                    className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface-muted p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={customerType === "person"}
                      onClick={() => {
                        setCustomerType("person");
                        setFieldErrors((prev) => ({ ...prev, company_name: "" }));
                      }}
                      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        customerType === "person"
                          ? "bg-primary text-on-primary shadow-xs"
                          : "text-fg-muted hover:bg-surface hover:text-fg"
                      }`}
                    >
                      <UserRound aria-hidden="true" className="size-4" />
                      <span>Person</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={customerType === "company"}
                      onClick={() => {
                        setCustomerType("company");
                        setFieldErrors((prev) => ({ ...prev, full_name: "" }));
                      }}
                      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        customerType === "company"
                          ? "bg-primary text-on-primary shadow-xs"
                          : "text-fg-muted hover:bg-surface hover:text-fg"
                      }`}
                    >
                      <Building2 aria-hidden="true" className="size-4" />
                      <span>Company</span>
                    </button>
                  </div>
                </div>

                {customerType === "company" ? (
                  <>
                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <label htmlFor="cust-company-name" className="title-4 text-fg">
                        Company Name <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="cust-company-name"
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        aria-invalid={fieldErrors.company_name ? "true" : undefined}
                        placeholder="Summit Tower Corp."
                        className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                      />
                      {fieldErrors.company_name && (
                        <span className="caption-5 text-destructive">{fieldErrors.company_name}</span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <label htmlFor="cust-full-name" className="title-4 text-fg">
                        Contact Person (optional)
                      </label>
                      <input
                        id="cust-full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        aria-invalid={fieldErrors.full_name ? "true" : undefined}
                        placeholder="Maria Clara"
                        className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                      />
                      {fieldErrors.full_name && (
                        <span className="caption-5 text-destructive">{fieldErrors.full_name}</span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label htmlFor="cust-full-name" className="title-4 text-fg">
                      Full Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="cust-full-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      aria-invalid={fieldErrors.full_name ? "true" : undefined}
                      placeholder="Maria Clara"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                    />
                    {fieldErrors.full_name && (
                      <span className="caption-5 text-destructive">{fieldErrors.full_name}</span>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="cust-phone" className="title-4 text-fg">
                    Phone Number
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0917 123 4567"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                  {fieldErrors.phone && (
                    <span className="caption-5 text-destructive">{fieldErrors.phone}</span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="cust-email" className="title-4 text-fg">
                    Email Address
                  </label>
                  <input
                    id="cust-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="customer@example.ph"
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="cust-address" className="title-4 text-fg">
                    Street Address / Building
                  </label>
                  <input
                    id="cust-address"
                    type="text"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                  />
                </div>

                <div className="sm:col-span-2">
                  <PhAddressFields
                    province={province}
                    city={city}
                    barangay={barangay}
                    showLocateButton={true}
                    onChange={(next) => {
                      setProvince(next.province);
                      setCity(next.city);
                      setBarangay(next.barangay);
                    }}
                    onCoordinatesLocated={({ lat, lng }) => {
                      setLatInput(lat.toFixed(6));
                      setLngInput(lng.toFixed(6));
                    }}
                  />
                </div>
              </div>

              {/* Geotagging Section (OpenStreetMap + GPS + Coordinates) */}
              <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-muted p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="title-4 text-fg">Service Location Geotag (OpenStreetMap)</p>
                    <p className="caption-5 text-fg-muted">
                      Click the map to drop a pin, use GPS, or enter coordinates for field technician dispatch.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGetCurrentLocation}
                    className={buttonClasses("secondary", "sm")}
                  >
                    <Crosshair aria-hidden="true" className="size-4 text-accent-strong" />
                    <span>Get Current Location</span>
                  </button>
                </div>

                {gpsStatus && <p className="caption-5 text-accent-strong">{gpsStatus}</p>}

                <CustomerLocationMap
                  latitude={parsedMapLat}
                  longitude={parsedMapLng}
                  onSelect={(lat, lng) => {
                    setLatInput(String(lat));
                    setLngInput(String(lng));
                  }}
                />

                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="cust-lat" className="caption-1 text-fg">
                      Latitude
                    </label>
                    <input
                      id="cust-lat"
                      type="text"
                      inputMode="decimal"
                      value={latInput}
                      onChange={(e) => setLatInput(e.target.value)}
                      placeholder="14.554729"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="cust-lng" className="caption-1 text-fg">
                      Longitude
                    </label>
                    <input
                      id="cust-lng"
                      type="text"
                      inputMode="decimal"
                      value={lngInput}
                      onChange={(e) => setLngInput(e.target.value)}
                      placeholder="121.024445"
                      className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-fg tabular-nums"
                    />
                  </div>
                  {(latInput || lngInput) && (
                    <button
                      type="button"
                      onClick={() => {
                        setLatInput("");
                        setLngInput("");
                      }}
                      className={buttonClasses("secondary", "sm")}
                    >
                      Clear Pin
                    </button>
                  )}
                </div>
              </div>

              <Combobox
                label="Payment Terms"
                allLabel="Select payment terms (optional)"
                options={
                  paymentTerms && !PAYMENT_TERM_OPTIONS.includes(paymentTerms)
                    ? [paymentTerms, ...PAYMENT_TERM_OPTIONS]
                    : PAYMENT_TERM_OPTIONS
                }
                value={paymentTerms}
                onChange={setPaymentTerms}
                placeholder="Search payment terms (e.g. Net 15, Net 30, COD)..."
              />

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cust-notes" className="title-4 text-fg">
                  Gate / Landmark / Servicing Notes
                </label>
                  <textarea
                    id="cust-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Green gate beside bakery; guard pass required on weekends."
                    className="w-full rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-base text-fg"
                  />
                </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-border bg-surface px-6 py-4">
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
                    <span>{editingId ? "Save changes" : "Create customer"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer AC Units Pop-up Modal */}
      {unitsModalCustomer && (
        <CustomerUnitsModal
          slug={slug}
          basePath={basePath}
          customer={unitsModalCustomer}
          timeZone={timeZone}
          businessName={businessName}
          defaultSignatoryName={defaultSignatoryName}
          currency={currency}
          onClose={() => setUnitsModalCustomer(null)}
          onUnitsChanged={() => startTransition(() => router.refresh())}
        />
      )}
    </div>
  );
}
