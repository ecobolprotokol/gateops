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
  const [loadError, setLoadError] = React.useState(false);
  const [category, setCategory] = React.useState<"PERSONEL" | "PERSIT">("PERSONEL");

  React.useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      try {
        const res = await fetch("/api/gps");
        if (!res.ok) throw new Error("Gagal mengambil data GPS");
        const data = await res.json();
        if (mounted && Array.isArray(data.data)) {
          setGpsData(data.data);
          setLoadError(false);
        } else if (mounted) {
          setLoadError(true);
        }
      } catch {
        // Keep the last successful data visible if a refresh fails.
        if (mounted) setLoadError(true);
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
  const withLocation = visibleData.filter((g): g is GPSData & { latitude: number; longitude: number } =>
    typeof g.latitude === "number" && typeof g.longitude === "number" && Number.isFinite(g.latitude) && Number.isFinite(g.longitude)
  );
  const activeCount = visibleData.filter(g => g.status === "AKTIF").length;
  const offlineCount = visibleData.filter(g => g.status === "OFFLINE").length;
  const markers = withLocation.map(g => ({
    id: g.personnelId,
    position: [g.latitude, g.longitude] as [number, number],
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

  const categoryLabel = category === "PERSONEL" ? "Personel" : "Keluarga";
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
        <div className="flex w-full gap-2 sm:w-auto" aria-label="Pilih kategori pemantauan">
          <Button className="flex-1 sm:flex-none" size="sm" variant={category === "PERSONEL" ? "default" : "outline"} aria-pressed={category === "PERSONEL"} onClick={() => setCategory("PERSONEL")}>Personel</Button>
          <Button className="flex-1 sm:flex-none" size="sm" variant={category === "PERSIT" ? "default" : "outline"} aria-pressed={category === "PERSIT"} onClick={() => setCategory("PERSIT")}>Keluarga</Button>
        </div>
      </div>

      {loadError && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
          Data GPS belum berhasil diperbarui. {gpsData.length > 0 ? "Data terakhir yang berhasil dimuat tetap ditampilkan." : "Periksa koneksi Anda; sistem akan mencoba kembali secara otomatis."}
        </div>
      )}

      <div className="grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.85fr)]">
        <div className="min-w-0">
          <div className="grid grid-cols-3 gap-2">
            <Card><CardContent className="flex min-h-[68px] flex-col justify-center gap-1 px-2 py-2 sm:px-3">
              <p className="text-[10px] leading-tight text-text-secondary sm:text-[11px]">Dipantau</p>
              <p className="text-lg font-semibold leading-none tabular-nums sm:text-xl">{loading ? "—" : visibleData.length}</p>
              <p className="truncate text-[9px] text-text-secondary sm:text-[10px]">{categoryLabel} di luar</p>
            </CardContent></Card>
            <Card><CardContent className="flex min-h-[68px] flex-col justify-center gap-1 px-2 py-2 sm:px-3">
              <p className="text-[10px] leading-tight text-text-secondary sm:text-[11px]">GPS aktif</p>
              <p className="text-lg font-semibold leading-none tabular-nums sm:text-xl">{loading ? "—" : activeCount}</p>
              <p className="truncate text-[9px] text-text-secondary sm:text-[10px]">Mengirim lokasi</p>
            </CardContent></Card>
            <Card><CardContent className="flex min-h-[68px] flex-col justify-center gap-1 px-2 py-2 sm:px-3">
              <p className="text-[10px] leading-tight text-text-secondary sm:text-[11px]">Lokasi</p>
              <p className="text-lg font-semibold leading-none tabular-nums sm:text-xl">{loading ? "—" : withLocation.length}</p>
              <p className="truncate text-[9px] text-text-secondary sm:text-[10px]">{offlineCount} offline</p>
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
              <ul className="divide-y divide-border">
                {visibleData.map(g => <li key={g.personnelId} className="py-1.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-[12px] font-semibold leading-tight">{g.nama}</p>
                    {statusBadge(g.status)}
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-text-secondary">{g.role === "PERSIT" ? "Keluarga" : [g.nrp, g.pangkat, g.jabatan].filter(Boolean).join(" · ")}</p>
                  <p className="mt-0.5 truncate text-[10px] text-text-secondary">{[g.exitGate, g.tujuan, g.keperluan].filter(Boolean).join(" · ") || "Informasi perjalanan tidak tersedia"}</p>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[9px] text-text-secondary">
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
                    <TableCell><p className="font-medium">{g.nama}</p><p className="text-xs text-text-secondary">{g.role === "PERSIT" ? "Keluarga" : [g.nrp, g.pangkat, g.jabatan].filter(Boolean).join(" · ")}</p></TableCell>
                    <TableCell>{statusBadge(g.status)}</TableCell>
                    <TableCell>{g.latitude !== null && g.longitude !== null ? <><p className="font-mono text-xs">{g.latitude.toFixed(6)}, {g.longitude.toFixed(6)}</p><p className="text-xs text-text-secondary">{g.exitGate || "—"}</p></> : <span className="text-xs text-text-secondary">Belum ada lokasi</span>}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-text-secondary">{formatDateTime(g.gpsUpdatedAt)}</TableCell>
                  </TableRow>)}</TableBody>
                </Table>
              </div>
              <div className="grid gap-2 md:hidden">
                {visibleData.map(g => <div key={g.personnelId} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="break-words text-sm font-medium">{g.nama}</p><p className="mt-0.5 text-xs text-text-secondary">{g.role === "PERSIT" ? "Keluarga" : [g.nrp, g.pangkat].filter(Boolean).join(" · ")}</p></div>{statusBadge(g.status)}</div>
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
