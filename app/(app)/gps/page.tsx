"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import nextDynamic from "next/dynamic";

const MapContainer = nextDynamic(() => import("react-leaflet").then(mod => mod.MapContainer), { ssr: false });
const TileLayer = nextDynamic(() => import("react-leaflet").then(mod => mod.TileLayer), { ssr: false });
const Marker = nextDynamic(() => import("react-leaflet").then(mod => mod.Marker), { ssr: false });
const Popup = nextDynamic(() => import("react-leaflet").then(mod => mod.Popup), { ssr: false });

interface GPSData {
  personnelId: string;
  nama: string;
  nrp: string;
  pangkat: string;
  jabatan: string;
  status: "AKTIF" | "OFFLINE" | "TIDAK AKTIF";
  latitude: number | null;
  longitude: number | null;
  permissionState: "GRANTED" | "DENIED";
  gpsUpdatedAt: string;
  exitGate: string;
  tujuan: string;
  keperluan: string;
  exitAt: string;
}

export default function GPSPage() {
  const [gpsData, setGpsData] = React.useState<GPSData[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/gps");
        const data = await res.json();
        if (data.data) {
          setGpsData(data.data);
        }
      } catch {}
      setLoading(false);
    };
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  const markers = gpsData.filter(g => g.latitude && g.longitude).map(g => ({
    position: [g.latitude!, g.longitude!] as [number, number],
    name: g.nama,
    nrp: g.nrp,
    pangkat: g.pangkat,
    jabatan: g.jabatan,
    status: g.status,
    exitGate: g.exitGate,
    tujuan: g.tujuan,
    keperluan: g.keperluan,
    exitAt: g.exitAt,
    gpsUpdatedAt: g.gpsUpdatedAt,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">GPS Tracking</h1>
        <p className="mt-1 text-text-secondary">Pantau lokasi personel yang sedang DI LUAR</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" style={{ height: "500px" }}>
          <CardHeader>
            <CardTitle>Peta Lokasi Personel DI LUAR</CardTitle>
          </CardHeader>
          <CardContent className="p-0" style={{ height: "calc(100% - 60px)" }}>
            {loading ? (
              <div className="p-5">
                <Skeleton className="h-full w-full" />
              </div>
            ) : markers.length === 0 ? (
              <div className="flex h-full items-center justify-center text-text-secondary">
                Belum ada personel DI LUAR dengan lokasi GPS.
              </div>
            ) : (
              <MapContainer
                center={markers[0].position}
                zoom={13}
                scrollWheelZoom={true}
                className="h-full w-full rounded-[10px]"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {markers.map((marker, idx) => (
                  <Marker key={idx} position={marker.position}>
                    <Popup>
                      <div className="min-w-[200px] space-y-1">
                        <p className="font-medium">{marker.name}</p>
                        <p className="text-label-sm text-text-secondary">{marker.nrp} &middot; {marker.pangkat} {marker.jabatan}</p>
                        <p className="text-label-sm text-text-secondary">{marker.exitGate}</p>
                        <p className="text-label-sm text-text-secondary">{marker.tujuan} &middot; {marker.keperluan}</p>
                        <p className="text-label-sm text-text-secondary">Keluar: {formatDateTime(marker.exitAt)}</p>
                        <Badge variant={marker.status === "AKTIF" ? "accent" : marker.status === "OFFLINE" ? "warning" : "neutral"} className="mt-1">
                          GPS: {marker.status}
                        </Badge>
                        <p className="text-label-sm text-text-secondary">Update: {formatDateTime(marker.gpsUpdatedAt)}</p>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daftar Personel DI LUAR</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                ))}
              </div>
            ) : gpsData.length === 0 ? (
              <p className="py-8 text-center text-text-secondary">Belum ada personel DI LUAR.</p>
            ) : (
              <ul className="divide-y divide-border">
                {gpsData.map(gps => (
                  <li key={gps.personnelId} className="py-3 first:pt-0 last:pb-0">
                    <p className="font-medium">{gps.nama}</p>
                    <p className="text-label-sm text-text-secondary">{gps.nrp} &middot; {gps.pangkat} {gps.jabatan}</p>
                    <p className="text-label-sm text-text-secondary">{gps.exitGate} &middot; {gps.tujuan} &middot; {gps.keperluan}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <Badge variant={gps.status === "AKTIF" ? "accent" : gps.status === "OFFLINE" ? "warning" : "neutral"}>
                        {gps.status}
                      </Badge>
                      <span className="text-label-sm text-text-secondary">
                        {gps.latitude && gps.longitude ? `${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)}` : "Belum ada lokasi"}
                      </span>
                    </div>
                    <p className="mt-1 text-label-sm text-text-secondary">Update: {formatDateTime(gps.gpsUpdatedAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detail GPS</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : gpsData.length === 0 ? (
            <p className="py-8 text-center text-text-secondary">Belum ada data GPS.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Personel</TableHead>
                    <TableHead>Status GPS</TableHead>
                    <TableHead>Lokasi Terakhir</TableHead>
                    <TableHead>Update</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gpsData.map(gps => (
                    <TableRow key={gps.personnelId}>
                      <TableCell>
                        <p className="font-medium">{gps.nama}</p>
                        <p className="text-label-sm text-text-secondary">{gps.nrp} &middot; {gps.pangkat} {gps.jabatan}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={gps.status === "AKTIF" ? "accent" : gps.status === "OFFLINE" ? "warning" : "neutral"}>
                          {gps.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {gps.latitude && gps.longitude ? (
                          <>
                            <p className="font-mono text-sm">{gps.latitude.toFixed(6)}, {gps.longitude.toFixed(6)}</p>
                            <p className="text-label-sm text-text-secondary">{gps.exitGate}</p>
                          </>
                        ) : (
                          <span className="text-text-secondary">Belum ada lokasi</span>
                        )}
                      </TableCell>
                      <TableCell className="text-label-sm text-text-secondary">
                        {formatDateTime(gps.gpsUpdatedAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}