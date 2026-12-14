"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Philippine address lists (PSGC) served as static files from /public/ph-address.
 * The province index (~80 KB) loads once; each province's barangays load only when chosen.
 */
export interface PhCity {
  code: string;
  name: string;
  /** Postal code when PSGC has one, otherwise "". */
  zip: string;
}

export interface PhProvince {
  name: string;
  slug: string;
  cities: PhCity[];
}

export interface PhBarangayFile {
  barangays: Record<string, string[]>;
  zips: Record<string, Record<string, string>>;
}

type Load<T> = { state: "loading" } | { state: "error" } | { state: "ready"; data: T };

const BASE = "/ph-address";
let indexPromise: Promise<PhProvince[]> | null = null;
const barangayCache = new Map<string, Promise<PhBarangayFile>>();

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  return (await res.json()) as T;
}

export function loadProvinces(): Promise<PhProvince[]> {
  indexPromise ??= getJson<{ provinces: PhProvince[] }>(`${BASE}/index.json`)
    .then((d) => d.provinces)
    .catch((e) => {
      indexPromise = null;
      throw e;
    });
  return indexPromise;
}

export function loadBarangays(provinceSlug: string): Promise<PhBarangayFile> {
  let p = barangayCache.get(provinceSlug);
  if (!p) {
    p = getJson<PhBarangayFile>(`${BASE}/barangays/${provinceSlug}.json`).catch((e) => {
      barangayCache.delete(provinceSlug);
      throw e;
    });
    barangayCache.set(provinceSlug, p);
  }
  return p;
}

export function resetPhAddressCache() {
  indexPromise = null;
  barangayCache.clear();
}

export function usePhAddress(provinceName: string, cityName: string) {
  const [provinces, setProvinces] = useState<Load<PhProvince[]>>({ state: "loading" });
  const [barangays, setBarangays] = useState<Load<PhBarangayFile> | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    loadProvinces().then(
      (data) => live && setProvinces({ state: "ready", data }),
      () => live && setProvinces({ state: "error" }),
    );
    return () => {
      live = false;
    };
  }, [tick]);

  const province = provinces.state === "ready" ? provinces.data.find((p) => p.name === provinceName) : undefined;
  const city = province?.cities.find((c) => c.name === cityName);

  useEffect(() => {
    if (!province) return;
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show loading state for the newly selected province
    setBarangays({ state: "loading" });
    loadBarangays(province.slug).then(
      (data) => live && setBarangays({ state: "ready", data }),
      () => live && setBarangays({ state: "error" }),
    );
    return () => {
      live = false;
    };
  }, [province, tick]);

  const retry = useCallback(() => setTick((t) => t + 1), []);

  return {
    status: provinces.state,
    provinceNames: provinces.state === "ready" ? provinces.data.map((p) => p.name) : [],
    cityNames: province ? province.cities.map((c) => c.name) : [],
    barangayStatus: !city ? "idle" : (barangays?.state ?? "loading"),
    barangayNames: city && barangays?.state === "ready" ? (barangays.data.barangays[city.code] ?? []) : [],
    zipFor: (name: string) => province?.cities.find((c) => c.name === name)?.zip ?? "",
    barangayZipFor: (name: string) =>
      (city && barangays?.state === "ready" ? barangays.data.zips[city.code]?.[name] : undefined) ?? city?.zip ?? "",
    retry,
  } as const;
}

export async function postalCodeFor(provinceName: string, cityName: string, barangay: string): Promise<string> {
  const province = (await loadProvinces()).find((p) => p.name === provinceName);
  const city = province?.cities.find((c) => c.name === cityName);
  if (!province || !city) return "";
  if (barangay) {
    try {
      const own = (await loadBarangays(province.slug)).zips[city.code]?.[barangay];
      if (own) return own;
    } catch {
      // Fall back to the city's code.
    }
  }
  return city.zip;
}
