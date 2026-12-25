"use client";

import { AlertCircle, CalendarCheck, CheckCircle2, Loader2, Send, ShieldCheck } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { STOREFRONT_SELECT_EVENT, type StorefrontSelectDetail } from "@/components/StorefrontActionLink";
import { GuidesMenu } from "@/components/GuidesMenu";
import { bookServiceManual } from "@/components/manuals/book-service";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { Turnstile, turnstileSiteKey } from "@/components/Turnstile";
import { Combobox } from "@/components/ui/Combobox";
import { PhAddressFields } from "@/components/ui/PhAddressFields";
import { appConfig } from "@/lib/config";
import { formatDate } from "@/lib/format";
import {
  submitPublicInquiryAction,
  type ServiceTypeCode,
  type SubmittedInquiry,
} from "@/lib/inquiry-actions";

const SERVICE_OPTIONS: { label: string; code: ServiceTypeCode }[] = [
  { label: "Aircon Cleaning", code: "cleaning" },
  { label: "Aircon Installation", code: "installation" },
  { label: "Repair / Troubleshooting", code: "repair" },
  { label: "Preventive Maintenance (PMS)", code: "pms" },
  { label: "Freon Charging", code: "freon_charging" },
  { label: "Inspection / Diagnostics", code: "inspection" },
  { label: "Aircon Unit Purchase", code: "unit_purchase" },
  { label: "Other Request", code: "other" },
];

const LABEL_TO_CODE = new Map(SERVICE_OPTIONS.map((o) => [o.label, o.code]));
const CODE_TO_LABEL = new Map(SERVICE_OPTIONS.map((o) => [o.code, o.label]));

export interface PublicInquiryFormProps {
  slug: string;
  businessName: string;
  timeZone: string;
  ctaBg?: string;
  ctaFg?: string;
}

export function PublicInquiryForm({ slug, businessName, timeZone, ctaBg, ctaFg }: PublicInquiryFormProps) {
  const id = useId();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [serviceLabel, setServiceLabel] = useState("Aircon Cleaning");
  const [preferredDate, setPreferredDate] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [barangay, setBarangay] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [message, setMessage] = useState("");
  // RA 10173: explicit opt-in must NEVER be pre-checked
  const [consentGiven, setConsentGiven] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [botToken, setBotToken] = useState<string | null>(null);
  const [botReset, setBotReset] = useState(0);
  const [submitted, setSubmitted] = useState<SubmittedInquiry | null>(null);

  useEffect(() => {
    function handleStorefrontSelect(event: Event) {
      const detail = (event as CustomEvent<StorefrontSelectDetail>).detail;
      if (!detail) return;
      const nextLabel = CODE_TO_LABEL.get(detail.serviceCode);
      if (nextLabel) {
        setServiceLabel(nextLabel);
      }
      if (detail.note) {
        setMessage((prev) => (prev.trim() === "" ? detail.note! : prev));
      }
    }
    window.addEventListener(STOREFRONT_SELECT_EVENT, handleStorefrontSelect);
    return () => window.removeEventListener(STOREFRONT_SELECT_EVENT, handleStorefrontSelect);
  }, []);

  function validateField(field: string, value: string | boolean): string | null {
    if (field === "full_name") {
      const v = String(value).trim();
      if (!v) return "Enter your full name.";
      if (v.length < 2) return "Name must be at least 2 characters.";
    }
    if (field === "phone") {
      const v = String(value).trim();
      const digits = v.replace(/\D/g, "");
      if (!v) return "Enter your mobile or landline number.";
      if (digits.length < 7 || digits.length > 15) return "Enter a valid phone number (e.g. 0917 123 4567).";
    }
    if (field === "email") {
      const v = String(value).trim();
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email address.";
    }
    if (field === "consent_given" && value !== true) {
      return "Please confirm your consent under the Data Privacy Act (RA 10173) before submitting.";
    }
    return null;
  }

  function handleBlur(field: string, value: string | boolean) {
    const err = validateField(field, value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorBanner(null);

    const nextErrors: Record<string, string> = {};
    for (const [k, v] of [
      ["full_name", fullName],
      ["phone", phone],
      ["email", email],
      ["consent_given", consentGiven],
    ] as const) {
      const err = validateField(k, v);
      if (err) nextErrors[k] = err;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorBanner("Please review the highlighted fields before sending your request.");
      return;
    }

    setFieldErrors({});
    if (turnstileSiteKey && !botToken) {
      setErrorBanner("Please complete the human check above the Submit button, then send your request.");
      return;
    }
    setSubmitting(true);

    const res = await submitPublicInquiryAction(slug, {
      full_name: fullName.trim(),
      phone: phone.trim(),
      email: email.trim() || null,
      address_line: addressLine.trim() || null,
      barangay: barangay.trim() || null,
      city: city.trim() || null,
      service_type: LABEL_TO_CODE.get(serviceLabel) ?? "other",
      preferred_date: preferredDate || null,
      message: message.trim() || null,
      consent_given: consentGiven,
      bot_token: botToken,
    });

    setSubmitting(false);
    // Turnstile tokens work once, so a retry always needs a fresh one.
    setBotToken(null);
    setBotReset((n) => n + 1);

    if (!res.ok || !res.inquiry) {
      setFieldErrors(res.fieldErrors);
      setErrorBanner(res.error ?? "Unable to submit your inquiry right now.");
      return;
    }

    setSubmitted(res.inquiry);
  }

  function resetForm() {
    setSubmitted(null);
    setFullName("");
    setPhone("");
    setEmail("");
    setServiceLabel("Aircon Cleaning");
    setPreferredDate("");
    setCity("");
    setBarangay("");
    setAddressLine("");
    setMessage("");
    setConsentGiven(false);
    setErrorBanner(null);
    setFieldErrors({});
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-4 rounded-xl border border-success/40 bg-surface p-6 shadow-sm sm:p-8 dark:shadow-none"
      >
        <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-success">
          <CheckCircle2 aria-hidden="true" className="size-6" />
        </span>
        <div>
          <p className="caption-3 text-success">Inquiry Received</p>
          <h3 className="mt-1 heading-5 text-fg">Thank you! Your request has been sent to {businessName}.</h3>
          <p className="mt-2 body-3 text-fg-muted">
            Reference <strong className="font-semibold text-fg tabular-nums">INQ-{submitted.id}</strong>{" "}
            &middot; Service: <strong className="font-semibold text-fg">{CODE_TO_LABEL.get(submitted.service_type) ?? submitted.service_type}</strong>
            {submitted.preferred_date ? ` • Preferred date: ${formatDate(submitted.preferred_date, timeZone)}` : ""}.
            A coordinator will reach out to confirm your schedule.
          </p>
        </div>
        <button type="button" onClick={resetForm} className={buttonClasses("secondary", "sm")}>
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8 dark:shadow-none"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 basis-72 items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-accent-strong">
            <CalendarCheck aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 className="heading-6 text-fg">Request a Service or Quote</h2>
            <p className="mt-1 body-6 text-fg-muted">
              Fill out the form below to book aircon cleaning, repair, installation, or unit pricing with {businessName}.
            </p>
          </div>
        </div>
        <GuidesMenu label="How to book" manuals={[bookServiceManual]} />
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-surface-muted p-4 body-6 text-destructive"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-name`} className="title-4 text-fg">
            Full Name <span className="text-destructive">*</span>
          </label>
          <input
            id={`${id}-name`}
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            onBlur={() => handleBlur("full_name", fullName)}
            aria-invalid={fieldErrors.full_name ? "true" : undefined}
            aria-describedby={fieldErrors.full_name ? `${id}-name-err` : undefined}
            placeholder="Juan Dela Cruz"
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg placeholder:text-fg-muted"
          />
          {fieldErrors.full_name && (
            <p id={`${id}-name-err`} className="flex items-center gap-1.5 caption-5 text-destructive">
              <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{fieldErrors.full_name}</span>
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-phone`} className="title-4 text-fg">
            Mobile / Phone Number <span className="text-destructive">*</span>
          </label>
          <input
            id={`${id}-phone`}
            type="tel"
            required
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => handleBlur("phone", phone)}
            aria-invalid={fieldErrors.phone ? "true" : undefined}
            aria-describedby={fieldErrors.phone ? `${id}-phone-err` : undefined}
            placeholder="0917 123 4567"
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg placeholder:text-fg-muted"
          />
          {fieldErrors.phone && (
            <p id={`${id}-phone-err`} className="flex items-center gap-1.5 caption-5 text-destructive">
              <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{fieldErrors.phone}</span>
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-email`} className="title-4 text-fg">
            Email Address (optional)
          </label>
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => handleBlur("email", email)}
            aria-invalid={fieldErrors.email ? "true" : undefined}
            aria-describedby={fieldErrors.email ? `${id}-email-err` : undefined}
            placeholder="juan@example.ph"
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg placeholder:text-fg-muted"
          />
          {fieldErrors.email && (
            <p id={`${id}-email-err`} className="flex items-center gap-1.5 caption-5 text-destructive">
              <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{fieldErrors.email}</span>
            </p>
          )}
        </div>

        <Combobox
          label="Service Needed"
          allLabel="Select a service"
          options={SERVICE_OPTIONS.map((o) => o.label)}
          value={serviceLabel}
          onChange={(v) => {
            if (v) setServiceLabel(v);
          }}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-date`} className="title-4 text-fg">
            Preferred Date (optional)
          </label>
          <input
            id={`${id}-date`}
            type="date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            aria-invalid={fieldErrors.preferred_date ? "true" : undefined}
            aria-describedby={fieldErrors.preferred_date ? `${id}-date-err` : undefined}
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
          />
          {fieldErrors.preferred_date && (
            <p id={`${id}-date-err`} className="flex items-center gap-1.5 caption-5 text-destructive">
              <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{fieldErrors.preferred_date}</span>
            </p>
          )}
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
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={`${id}-address`} className="title-4 text-fg">
            Street / Unit / Building
          </label>
          <input
            id={`${id}-address`}
            type="text"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="Unit 4B, 123 Main St"
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg placeholder:text-fg-muted"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-message`} className="title-4 text-fg">
          Unit Details or Notes (optional)
        </label>
        <textarea
          id={`${id}-message`}
          rows={3}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="e.g., 2 split-type 1.5HP inverter units for general cleaning, morning schedule preferred."
          className="w-full rounded-lg border border-border-strong bg-surface px-4 py-3 text-base text-fg placeholder:text-fg-muted"
        />
      </div>

      {/* RA 10173 Explicit Opt-In Consent */}
      <div className="rounded-lg border border-border bg-surface-muted p-4">
        <div className="flex items-start gap-3">
          <input
            id={`${id}-consent`}
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => {
              setConsentGiven(e.target.checked);
              if (e.target.checked) {
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.consent_given;
                  return next;
                });
              }
            }}
            aria-invalid={fieldErrors.consent_given ? "true" : undefined}
            aria-describedby={fieldErrors.consent_given ? `${id}-consent-err` : undefined}
            className="mt-1 size-5 shrink-0 cursor-pointer accent-[var(--primary)]"
          />
          <label htmlFor={`${id}-consent`} className="body-6 text-fg">
            <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
              <ShieldCheck aria-hidden="true" className="size-4 text-accent-strong" />
              <span>Data Privacy Consent (RA 10173):</span>
            </span>{" "}
            I explicitly consent to {businessName} collecting and processing my contact details and
            service location solely to respond to this inquiry and schedule aircon servicing, in
            accordance with the Philippine Data Privacy Act of 2012 and the{" "}
            <a
              href={`${appConfig.marketingUrl}/privacy`}
              target="_blank"
              rel="noreferrer"
              className="text-accent-strong underline underline-offset-4"
            >
              Privacy Policy
            </a>
            .
          </label>
        </div>
        {fieldErrors.consent_given && (
          <p id={`${id}-consent-err`} className="mt-2 flex items-center gap-1.5 caption-5 text-destructive">
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{fieldErrors.consent_given}</span>
          </p>
        )}
      </div>

      <Turnstile onToken={setBotToken} resetKey={botReset} />

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          style={ctaBg && ctaFg ? { backgroundColor: ctaBg, color: ctaFg } : undefined}
          className={buttonClasses(
            "primary",
            "md",
            "w-full sm:w-auto transition-opacity duration-200 hover:opacity-90 disabled:opacity-60",
          )}
        >
          {submitting ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              <span>Sending request...</span>
            </>
          ) : (
            <>
              <Send aria-hidden="true" className="size-4" />
              <span>Submit inquiry</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
