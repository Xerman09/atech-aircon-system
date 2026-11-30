"use client";

import dynamic from "next/dynamic";
import type { DashboardCustomerPin } from "@/lib/dashboard";

const CustomerPinsMapInner = dynamic(() => import("@/components/CustomerPinsMapInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-xl border border-border bg-surface-muted/40 body-6 text-fg-muted">
      Loading OpenStreetMap customer pins...
    </div>
  ),
});

export function CustomerPinsMap({ pins }: { pins: DashboardCustomerPin[] }) {
  return <CustomerPinsMapInner pins={pins} />;
}
