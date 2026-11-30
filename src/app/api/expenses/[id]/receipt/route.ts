import { NextResponse } from "next/server";
import { getBffSharedSecret, getServerApiUrl } from "@/lib/config";
import { getSessionToken } from "@/lib/session";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
  }

  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  const bffSecret = getBffSharedSecret();
  if (bffSecret) {
    headers["X-BFF-Secret"] = bffSecret;
  }

  try {
    const upstream = await fetch(`${getServerApiUrl()}/expenses/${id}/receipt`, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: upstream.status === 404 ? "Receipt not found" : "Unable to load receipt" },
        { status: upstream.status },
      );
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Upstream API unreachable" }, { status: 502 });
  }
}
