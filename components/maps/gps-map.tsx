"use client";

import * as React from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";

export interface GPSMapMarker {
  id: string;
  position: [number, number];
  name: string;
  nrp: string;
  pangkat: string;
  jabatan: string;
  status: "AKTIF" | "OFFLINE" | "TIDAK AKTIF";
  exitGate: string;
  tujuan: string;
  keperluan: string;
  exitAt: string;
  gpsUpdatedAt: string;
}

const personIcon = L.divIcon({
  className: "gps-person-marker",
  html: '<span class="gps-person-marker__dot"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -12],
});

function MapViewport({ markers }: { markers: GPSMapMarker[] }) {
  const map = useMap();
  const boundsKey = markers.map(m => m.position.join(",")).join("|");

  React.useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 100);
    return () => window.clearTimeout(timer);
  }, [map]);

  React.useEffect(() => {
    if (markers.length === 1) {
      map.setView(markers[0].position, Math.max(map.getZoom(), 15), { animate: true });
    } else if (markers.length > 1) {
      map.fitBounds(L.latLngBounds(markers.map(m => m.position)), { padding: [36, 36], maxZoom: 16, animate: true });
    }
  }, [map, boundsKey]); // Refit only when tracked positions change.

  return null;
}

export default function GPSMap({ markers }: { markers: GPSMapMarker[] }) {
  const initialCenter: [number, number] = markers[0]?.position ?? [-2.5, 118];
  return (
    <MapContainer
      center={initialCenter}
      zoom={markers.length ? 13 : 5}
      scrollWheelZoom
      doubleClickZoom
      dragging
      zoomControl
      className="gps-map h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        updateWhenIdle
        keepBuffer={4}
      />
      <MapViewport markers={markers} />
      {markers.map(marker => (
        <Marker key={marker.id} position={marker.position} icon={personIcon}>
          <Popup>
            <div className="min-w-[210px] space-y-1">
              <p className="font-semibold">{marker.name}</p>
              <p className="text-xs text-gray-600">{marker.nrp} · {marker.pangkat} {marker.jabatan}</p>
              <p className="text-xs text-gray-600">{marker.exitGate}</p>
              <p className="text-xs text-gray-600">{marker.tujuan} · {marker.keperluan}</p>
              <p className="text-xs text-gray-600">Keluar: {formatDateTime(marker.exitAt)}</p>
              <Badge variant={marker.status === "AKTIF" ? "accent" : marker.status === "OFFLINE" ? "warning" : "neutral"}>GPS: {marker.status}</Badge>
              <p className="text-xs text-gray-600">Update: {formatDateTime(marker.gpsUpdatedAt)}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
