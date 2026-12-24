import { NextResponse, type NextRequest } from "next/server";
import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";

export async function GET(request: NextRequest) {
  const lat = request.nextUrl.searchParams.get("lat") ?? "";
  const lng = request.nextUrl.searchParams.get("lng") ?? "";

  const headers = new Headers({ Accept: "application/json" });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    headers.set("X-BFF-Secret", secret);
    const visitorIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (visitorIp) {
      headers.set("X-Client-IP", visitorIp);
    }
  }

  try {
    const upstream = await fetch(
      `${getServerApiUrl()}/public/geo/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
      {
        method: "GET",
        headers,
        cache: "no-store",
      },
    );
    const json = await upstream.json().catch(() => null);
    return NextResponse.json(
      json ?? {
        success: false,
        data: null,
        error: { code: "upstream_error", message: "Could not look up your address right now." },
      },
      { status: upstream.status },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: { code: "network_error", message: "Could not reach the location service right now." },
      },
      { status: 502 },
    );
  }
}
