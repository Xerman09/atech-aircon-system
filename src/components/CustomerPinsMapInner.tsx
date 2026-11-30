"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { buildNavigationUrl } from "@/lib/crm";
import type { DashboardCustomerPin } from "@/lib/dashboard";

const PIN_ICON = L.divIcon({
  className: "",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0284C7;border:3px solid #0F294A;box-shadow:0 2px 6px rgba(15,41,74,0.4);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  popupAnchor: [0, -10],
});

const DEFAULT_CENTER: [number, number] = [14.5995, 120.9842];

export default function CustomerPinsMapInner({ pins }: { pins: DashboardCustomerPin[] }) {
  const center: [number, number] =
    pins.length > 0 ? [pins[0].latitude, pins[0].longitude] : DEFAULT_CENTER;

  return (
    <MapContainer
      center={center}
      zoom={pins.length > 0 ? 12 : 11}
      scrollWheelZoom={false}
      className="h-72 w-full rounded-xl border border-border z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pins.map((pin) => (
        <Marker key={pin.id} position={[pin.latitude, pin.longitude]} icon={PIN_ICON}>
          <Popup>
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-slate-900">{pin.full_name}</p>
              <p className="text-slate-600">
                {[pin.barangay, pin.city].filter(Boolean).join(", ") || "Geotagged location"}
              </p>
              <p className="text-slate-600">
                {pin.unit_count} AC {pin.unit_count === 1 ? "unit" : "units"}
              </p>
              <a
                href={buildNavigationUrl(pin.latitude, pin.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block font-semibold text-sky-700 underline"
              >
                Open Directions
              </a>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
