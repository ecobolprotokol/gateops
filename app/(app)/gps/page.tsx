"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import nextDynamic from "next/dynamic";
import { Button } from "@/components/ui/button";

const GPSMap = nextDynamic(() => import("@/components/maps/gps-map"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-text-secondary">Memuat peta…</div>,
});

interface GPSData {
  personnelId: string;
  role: "PERSONEL" | "PERSIT";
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
  const [category, setCategory] = React.useState<"PERSONEL" | "PERSIT">("PERSONEL");

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/gps");
        const data = await res.json();
        if (data.data) setGpsData(data.data);
      } catch {}
      setLoading(false);
    };
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  const visibleData = gpsData.filter(g => g.role === category);
  const markers = visibleData.filter(g => g.latitude !== null && g.longitude !== null && Number.isFinite(g.latitude) && Number.isFinite(g.longitude)).map(g => ({
    id: g.personnelId,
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
    <div className="space-y-5">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">GPS Tracking</h1>
        <p className="mt-1 text-text-secondary">Pantau lokasi akun yang sedang DI LUAR</p>
      </div>
      <div className="flex flex-wrap gap-2"><Button size="sm" variant={category === "PERSONEL" ? "default" : "outline"} onClick={() => setCategory("PERSONEL")}>Personel</Button><Button size="sm" variant={category === "PERSIT" ? "default" : "outline"} onClick={() => setCategory("PERSIT")}>Keluarga (Persit)</Button></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" style={{ height: "560px", minHeight: "460px" }}>
          <CardHeader><CardTitle>Peta Lokasi {category === "PERSONEL" ? "Personel" : "Keluarga (Persit)"} DI LUAR</CardTitle></CardHeader>
          <CardContent className="p-0" style={{ height: "calc(100% - 64px)", minHeight: "420px" }}>
            {loading ? <div className="p-5"><Skeleton className="h-full w-full" /></div> :
              markers.length === 0 ? <div className="flex h-full items-center justify-center text-text-secondary">Belum ada {category === "PERSONEL" ? "personel" : "Persit"} DI LUAR dengan lokasi GPS.</div> :
              <GPSMap markers={markers} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Daftar {category === "PERSONEL" ? "Personel" : "Persit"} DI LUAR</CardTitle></CardHeader>
          <CardContent>
            {loading ? <div className="space-y-3"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-full" /></div> :
              visibleData.length === 0 ? <p className="py-8 text-center text-text-secondary">Belum ada data {category === "PERSONEL" ? "personel" : "Persit"} DI LUAR.</p> :
              <ul className="divide-y divide-border">
                {visibleData.map(g => <li key={g.personnelId} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-medium">{g.nama}</p>
                  <p className="text-label-sm text-text-secondary">{g.role === "PERSIT" ? "Keluarga (Persit)" : [g.nrp,g.pangkat,g.jabatan].filter(Boolean).join(" · ")}</p>
                  <p className="text-label-sm text-text-secondary">{g.exitGate} · {g.tujuan} · {g.keperluan}</p>
                  <div className="mt-2 flex items-center justify-between"><Badge variant={g.status === "AKTIF" ? "accent" : g.status === "OFFLINE" ? "warning" : "neutral"}>{g.status}</Badge><span className="text-label-sm text-text-secondary">{g.latitude !== null && g.longitude !== null ? `${g.latitude.toFixed(6)}, ${g.longitude.toFixed(6)}` : "Belum ada lokasi"}</span></div>
                  <p className="mt-1 text-label-sm text-text-secondary">Update: {formatDateTime(g.gpsUpdatedAt)}</p>
                </li>)}
              </ul>}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Detail GPS {category === "PERSONEL" ? "Personel" : "Persit"}</CardTitle></CardHeader>
        <CardContent>
          {loading ? <div className="space-y-3">{[1,2,3].map(i=><Skeleton key={i} className="h-9 w-full"/>)}</div> :
            visibleData.length === 0 ? <p className="py-8 text-center text-text-secondary">Belum ada data GPS.</p> :
            <div className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead>Status GPS</TableHead><TableHead>Lokasi Terakhir</TableHead><TableHead>Update</TableHead></TableRow></TableHeader>
              <TableBody>{visibleData.map(g=><TableRow key={g.personnelId}>
                <TableCell><p className="font-medium">{g.nama}</p><p className="text-label-sm text-text-secondary">{g.role === "PERSIT" ? "Keluarga (Persit)" : [g.nrp,g.pangkat,g.jabatan].filter(Boolean).join(" · ")}</p></TableCell>
                <TableCell><Badge variant={g.status === "AKTIF" ? "accent" : g.status === "OFFLINE" ? "warning" : "neutral"}>{g.status}</Badge></TableCell>
                <TableCell>{g.latitude !== null && g.longitude !== null ? <><p className="font-mono text-sm">{g.latitude.toFixed(6)}, {g.longitude.toFixed(6)}</p><p className="text-label-sm text-text-secondary">{g.exitGate}</p></> : <span className="text-text-secondary">Belum ada lokasi</span>}</TableCell>
                <TableCell className="text-label-sm text-text-secondary">{formatDateTime(g.gpsUpdatedAt)}</TableCell>
              </TableRow>)}</TableBody>
            </Table></div>}
        </CardContent>
      </Card>
    </div>
  );
}
