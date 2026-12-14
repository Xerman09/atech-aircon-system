import { appConfig } from "@/lib/config";

export interface LocatedAddress {
  province: string | null;
  city: string | null;
  barangay: string | null;
  postal_code: string | null;
}

export class LocationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LocationError";
  }
}

const POSITION_MESSAGES: Record<number, string> = {
  1: "Location access is blocked. Allow it in your browser settings, or choose your address from the lists.",
  2: "We could not find your location. Choose your address from the lists.",
  3: "Finding your location took too long. Try again, or choose your address from the lists.",
};

export function currentPosition(
  geo: Geolocation | undefined = typeof navigator !== "undefined" ? navigator.geolocation : undefined,
): Promise<{ lat: number; lng: number }> {
  if (!geo) {
    return Promise.reject(
      new LocationError("This browser cannot share your location. Choose your address from the lists."),
    );
  }
  return new Promise((resolve, reject) => {
    geo.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new LocationError(POSITION_MESSAGES[err.code] ?? POSITION_MESSAGES[2])),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  });
}

export async function reverseGeocode(lat: number, lng: number): Promise<LocatedAddress> {
  const url = `${appConfig.publicApiUrl}/public/geo/reverse?lat=${encodeURIComponent(lat.toFixed(5))}&lng=${encodeURIComponent(lng.toFixed(5))}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    data?: LocatedAddress;
    error?: { message?: string; details?: { fields?: { location?: string } } };
  } | null;

  if (!res.ok || !json?.success || !json.data) {
    throw new LocationError(
      json?.error?.details?.fields?.location ??
        json?.error?.message ??
        "Could not look up your address right now. Choose it from the lists below.",
    );
  }
  return json.data;
}
