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
  loading: () => <div className="flex h-full items-center justify-center text-sm text-text-secondary">Memuat peta…</div>,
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
    let mounted = true;
    const fetchData = async () => {
      try {
        const res = await fetch("/api/gps");
        if (!res.ok) throw new Error("Gagal mengambil data GPS");
        const data = await res.json();
        if (mounted && Array.isArray(data.data)) setGpsData(data.data);
      } catch {
        // Keep the last successful data visible if a refresh fails.
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const visibleData = gpsData.filter(g => g.role === category);
  const withLocation = visibleData.filter(g => g.latitude !== null && g.longitude !== null && Number.isFinite(g.latitude) && Number.isFinite(g.longitude));
  const activeCount = visibleData.filter(g => g.status === "AKTIF").length;
  const offlineCount = visibleData.filter(g => g.status === "OFFLINE").length;
  const markers = withLocation.map(g => ({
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

  const categoryLabel = category === "PERSONEL" ? "Personel" : "Keluarga (Persit)";
  const statusBadge = (status: GPSData["status"]) => (
    <Badge variant={status === "AKTIF" ? "accent" : status === "OFFLINE" ? "warning" : "neutral"}>{status}</Badge>
  );

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">GPS Tracking</h1>
          <p className="mt-1 text-sm text-text-secondary">Pantau lokasi akun yang sedang berada di luar area.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button className="flex-1 sm:flex-none" size="sm" variant={category === "PERSONEL" ? "default" : "outline"} onClick={() => setCategory("PERSONEL")}>Personel</Button>
          <Button className="flex-1 sm:flex-none" size="sm" variant={category === "PERSIT" ? "default" : "outline"} onClick={() => setCategory("PERSIT")}>Keluarga (Persit)</Button>
        </div>
      </div>

      <div className="grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.85fr)]">
        <div className="min-w-0 rounded-xl bg-muted/30 p-2 sm:p-3">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Card><CardContent className="flex min-h-[76px] items-center justify-between gap-2 p-3">
            <div className="min-w-0"><p className="text-[11px] leading-tight text-text-secondary sm:text-xs">Sedang dipantau</p><p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{loading ? "—" : visibleData.length}</p></div>
            <span className="hidden text-[11px] text-text-secondary sm:block">{categoryLabel} di luar</span>
          </CardContent></Card>
          <Card><CardContent className="flex min-h-[76px] items-center justify-between gap-2 p-3">
            <div className="min-w-0"><p className="text-[11px] leading-tight text-text-secondary sm:text-xs">GPS aktif</p><p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{loading ? "—" : activeCount}</p></div>
            <span className="hidden text-[11px] text-text-secondary sm:block">Mengirim lokasi</span>
          </CardContent></Card>
          <Card><CardContent className="flex min-h-[76px] items-center justify-between gap-2 p-3">
            <div className="min-w-0"><p className="text-[11px] leading-tight text-text-secondary sm:text-xs">Lokasi tersedia</p><p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{loading ? "—" : withLocation.length}</p></div>
            <span className="text-[10px] text-text-secondary sm:text-[11px]">{offlineCount} offline</span>
          </CardContent></Card>
        </div>
        </div>
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Daftar {categoryLabel}</CardTitle>
              <Badge variant="neutral">{visibleData.length}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? <div className="space-y-3"><Skeleton className="h-14 w-full" /><Skeleton className="h-14 w-full" /><Skeleton className="h-14 w-full" /></div> :
              visibleData.length === 0 ? <p className="py-10 text-center text-sm text-text-secondary">Belum ada data {categoryLabel.toLowerCase()} yang sedang di luar.</p> :
              <ul className="max-h-[500px] divide-y divide-border overflow-y-auto">
                {visibleData.map(g => <li key={g.personnelId} className="py-2 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-semibold">{g.nama}</p>
                    {statusBadge(g.status)}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-text-secondary">{g.role === "PERSIT" ? "Keluarga (Persit)" : [g.nrp, g.pangkat, g.jabatan].filter(Boolean).join(" · ")}</p>
                  <p className="mt-1 truncate text-[11px] text-text-secondary">{[g.exitGate, g.tujuan, g.keperluan].filter(Boolean).join(" · ") || "Informasi perjalanan tidak tersedia"}</p>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-text-secondary">
                    <span className="truncate font-mono">{g.latitude !== null && g.longitude !== null ? `${g.latitude.toFixed(5)}, ${g.longitude.toFixed(5)}` : "Belum ada lokasi"}</span>
                    <span className="shrink-0">{formatDateTime(g.gpsUpdatedAt)}</span>
                  </div>
                </li>)}
              </ul>}
          </CardContent>
        </Card>
      </div>

      <div className="grid min-w-0 gap-3">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader className="space-y-1 pb-3">
            <CardTitle>Peta Lokasi {categoryLabel}</CardTitle>
            <p className="text-xs font-normal text-text-secondary">{withLocation.length} titik lokasi · diperbarui otomatis setiap 15 detik</p>
          </CardHeader>
          <CardContent className="p-0">
            <div className="h-[360px] sm:h-[460px] xl:h-[500px]">
              {loading ? <div className="h-full p-4"><Skeleton className="h-full w-full rounded-lg" /></div> :
                markers.length === 0 ? <div className="flex h-full items-center justify-center px-6 text-center text-sm text-text-secondary">Belum ada {categoryLabel.toLowerCase()} di luar dengan koordinat GPS yang tersedia.</div> :
                <GPSMap markers={markers} />}
            </div>
          </CardContent>
        </Card>

      </div>

      <Card>
        <CardHeader className="gap-1 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Detail GPS {categoryLabel}</CardTitle>
            <span className="text-xs text-text-secondary">{visibleData.length} akun</span>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}</div> :
            visibleData.length === 0 ? <p className="py-8 text-center text-sm text-text-secondary">Belum ada data GPS.</p> :
            <>
              <div className="hidden overflow-x-auto rounded-lg border border-border md:block">
                <Table>
                  <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead>Status GPS</TableHead><TableHead>Lokasi Terakhir</TableHead><TableHead>Update Terakhir</TableHead></TableRow></TableHeader>
                  <TableBody>{visibleData.map(g => <TableRow key={g.personnelId}>
                    <TableCell><p className="font-medium">{g.nama}</p><p className="text-xs text-text-secondary">{g.role === "PERSIT" ? "Keluarga (Persit)" : [g.nrp, g.pangkat, g.jabatan].filter(Boolean).join(" · ")}</p></TableCell>
                    <TableCell>{statusBadge(g.status)}</TableCell>
                    <TableCell>{g.latitude !== null && g.longitude !== null ? <><p className="font-mono text-xs">{g.latitude.toFixed(6)}, {g.longitude.toFixed(6)}</p><p className="text-xs text-text-secondary">{g.exitGate || "—"}</p></> : <span className="text-xs text-text-secondary">Belum ada lokasi</span>}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-text-secondary">{formatDateTime(g.gpsUpdatedAt)}</TableCell>
                  </TableRow>)}</TableBody>
                </Table>
              </div>
              <div className="grid gap-2 md:hidden">
                {visibleData.map(g => <div key={g.personnelId} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="break-words text-sm font-medium">{g.nama}</p><p className="mt-0.5 text-xs text-text-secondary">{g.role === "PERSIT" ? "Keluarga (Persit)" : [g.nrp, g.pangkat].filter(Boolean).join(" · ")}</p></div>{statusBadge(g.status)}</div>
                  <p className="mt-2 break-all font-mono text-xs">{g.latitude !== null && g.longitude !== null ? `${g.latitude.toFixed(6)}, ${g.longitude.toFixed(6)}` : "Belum ada lokasi"}</p>
                  <p className="mt-1 text-xs text-text-secondary">{formatDateTime(g.gpsUpdatedAt)}</p>
                </div>)}
              </div>
            </>}
        </CardContent>
      </Card>
    </div>
  );
}
