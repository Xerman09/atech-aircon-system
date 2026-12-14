import { NextResponse, type NextRequest } from "next/server";
import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import { getSessionToken } from "@/lib/session";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string; filename: string }> },
) {
  const { id, filename } = await context.params;
  if (!/^[1-9]\d{0,18}$/.test(id) || !/^quote-[1-9]\d{0,18}-[a-f0-9]{16}\.(jpg|png|webp)$/.test(filename)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const token = await getSessionToken();
  if (!token) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const headers = new Headers({ Authorization: `Bearer ${token}` });
  const secret = getBffSharedSecret();
  if (secret.length >= 32) {
    headers.set("X-BFF-Secret", secret);
  }

  try {
    const upstream = await fetch(
      `${getServerApiUrl()}/quotations/${id}/attachments/${encodeURIComponent(filename)}`,
      { method: "GET", headers, cache: "no-store" },
    );
    if (!upstream.ok) {
      return new NextResponse("Not Found", { status: upstream.status });
    }
    const contentType = upstream.headers.get("content-type") ?? "image/jpeg";
    const bytes = await upstream.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Bad Gateway", { status: 502 });
  }
}
