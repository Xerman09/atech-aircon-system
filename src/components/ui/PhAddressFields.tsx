"use client";

import { Loader2, LocateFixed, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Combobox } from "@/components/ui/Combobox";
import { currentPosition, LocationError, reverseGeocode } from "@/lib/geo";
import { postalCodeFor, usePhAddress } from "@/lib/ph-address";

export interface PhAddressValue {
  province: string;
  city: string;
  barangay: string;
  postalCode?: string;
}

export interface PhAddressFieldsProps {
  province: string;
  city: string;
  barangay: string;
  postalCode?: string;
  showPostalCode?: boolean;
  showLocateButton?: boolean;
  onChange: (next: PhAddressValue) => void;
  /** Optional callback receiving GPS coordinates when "Use my current location" succeeds. */
  onCoordinatesLocated?: (coords: { lat: number; lng: number }) => void;
  provinceError?: string;
  cityError?: string;
  barangayError?: string;
  postalCodeError?: string;
}

/**
 * Cascading Philippine PSGC searchable address selector (Province -> City/Municipality -> Barangay + optional Postal Code),
 * matching the business registration form, with optional GPS auto-fill via /v1/public/geo/reverse.
 */
export function PhAddressFields({
  province,
  city,
  barangay,
  postalCode = "",
  showPostalCode = false,
  showLocateButton = true,
  onChange,
  onCoordinatesLocated,
  provinceError,
  cityError,
  barangayError,
  postalCodeError,
}: PhAddressFieldsProps) {
  const address = usePhAddress(province, city);
  const [locating, setLocating] = useState(false);
  const [locateMessage, setLocateMessage] = useState<{ type: "status" | "error"; text: string } | null>(null);

  function handleProvinceChange(nextProvince: string) {
    setLocateMessage(null);
    onChange({
      province: nextProvince,
      city: "",
      barangay: "",
      ...(showPostalCode ? { postalCode: "" } : {}),
    });
  }

  function handleCityChange(nextCity: string) {
    setLocateMessage(null);
    onChange({
      province,
      city: nextCity,
      barangay: "",
      ...(showPostalCode ? { postalCode: address.zipFor(nextCity) } : {}),
    });
  }

  function handleBarangayChange(nextBarangay: string) {
    setLocateMessage(null);
    onChange({
      province,
      city,
      barangay: nextBarangay,
      ...(showPostalCode
        ? { postalCode: nextBarangay ? address.barangayZipFor(nextBarangay) : address.zipFor(city) }
        : {}),
    });
  }

  async function handleLocate() {
    setLocating(true);
    setLocateMessage(null);
    try {
      const { lat, lng } = await currentPosition();
      onCoordinatesLocated?.({ lat, lng });
      const found = await reverseGeocode(lat, lng);
      if (!found.province) {
        setLocateMessage({
          type: "error",
          text: "Could not match your location to a Philippine province. Please select from the lists below.",
        });
        return;
      }
      const nextCity = found.city ?? "";
      const nextBarangay = found.barangay ?? "";
      const zip =
        showPostalCode && nextCity
          ? (await postalCodeFor(found.province, nextCity, nextBarangay)) || (found.postal_code ?? "")
          : found.postal_code ?? "";
      onChange({
        province: found.province,
        city: nextCity,
        barangay: nextBarangay,
        ...(showPostalCode ? { postalCode: zip } : {}),
      });
      const filled = [nextBarangay, nextCity, found.province].filter(Boolean).join(", ");
      setLocateMessage({
        type: "status",
        text: `Filled from your location: ${filled}. You can adjust any field below.`,
      });
    } catch (err) {
      setLocateMessage({
        type: "error",
        text:
          err instanceof LocationError
            ? err.message
            : "Could not look up your location. Please choose your address from the lists.",
      });
    } finally {
      setLocating(false);
    }
  }

  // Keep any existing custom/legacy value selectable so editing older records never blanks out their address.
  const provinceOptions =
    province && !address.provinceNames.includes(province)
      ? [province, ...address.provinceNames]
      : address.provinceNames;
  const cityOptions =
    city && !address.cityNames.includes(city) ? [city, ...address.cityNames] : address.cityNames;
  const barangayOptions =
    barangay && !address.barangayNames.includes(barangay)
      ? [barangay, ...address.barangayNames]
      : address.barangayNames;

  return (
    <div className="flex flex-col gap-4">
      {showLocateButton && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={locating}
            aria-busy={locating}
            onClick={() => void handleLocate()}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-fg transition-colors hover:bg-surface-muted disabled:opacity-60"
          >
            {locating ? (
              <Loader2 aria-hidden="true" className="size-3.5 animate-spin text-accent-strong" />
            ) : (
              <LocateFixed aria-hidden="true" className="size-3.5 text-accent-strong" />
            )}
            <span>{locating ? "Finding your address..." : "Use my current location"}</span>
          </button>
          {address.status === "error" && (
            <button
              type="button"
              onClick={address.retry}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-strong hover:underline"
            >
              <RefreshCw aria-hidden="true" className="size-3.5" />
              <span>Retry address lists</span>
            </button>
          )}
        </div>
      )}

      {locateMessage && (
        <p
          role={locateMessage.type === "error" ? "alert" : "status"}
          className={`text-xs ${locateMessage.type === "error" ? "text-destructive" : "text-fg-muted"}`}
        >
          {locateMessage.text}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Combobox
            label="Province / Metro Manila"
            allLabel={address.status === "loading" ? "Loading provinces..." : "Select province"}
            placeholder="Search province..."
            value={province}
            options={provinceOptions}
            onChange={handleProvinceChange}
          />
          {provinceError && (
            <p role="alert" className="text-xs text-destructive">
              {provinceError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <Combobox
            label="City / Municipality"
            allLabel={province ? "Select city or municipality" : "Choose province first"}
            placeholder="Search city or municipality..."
            value={city}
            options={cityOptions}
            onChange={handleCityChange}
          />
          {cityError && (
            <p role="alert" className="text-xs text-destructive">
              {cityError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <Combobox
            label="Barangay"
            allLabel={
              !city
                ? "Choose city first"
                : address.barangayStatus === "loading"
                  ? "Loading barangays..."
                  : "Select barangay"
            }
            placeholder="Search barangay..."
            value={barangay}
            options={barangayOptions}
            onChange={handleBarangayChange}
          />
          {barangayError && (
            <p role="alert" className="text-xs text-destructive">
              {barangayError}
            </p>
          )}
        </div>

        {showPostalCode && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ph-postal-code" className="caption-5 font-medium text-fg">
              Postal Code
            </label>
            <input
              id="ph-postal-code"
              type="text"
              maxLength={10}
              value={postalCode}
              onChange={(e) =>
                onChange({
                  province,
                  city,
                  barangay,
                  postalCode: e.target.value,
                })
              }
              placeholder="e.g. 1600"
              className="h-11 rounded-md border border-border-strong bg-surface px-3 text-base text-fg focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {postalCodeError && (
              <p role="alert" className="text-xs text-destructive">
                {postalCodeError}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
