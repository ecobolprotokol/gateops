"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { QrCode, MapPin, Clock, History, Activity, User, Phone, Newspaper, Bell, ArrowRight } from "lucide-react";
import { getCurrentActivityAction, getRecentActivitiesAction, getCurrentAccountRoleAction } from "@/app/actions/activity";
import { getNewsListAction, getUnreadNewsCountAction } from "@/app/actions/news";

interface BerandaPageProps {
  searchParams: Promise<{}>;
}

export default function BerandaPage({ searchParams: _searchParams }: BerandaPageProps) {
  const router = useRouter();
  const [presence, setPresence] = React.useState<"DI DALAM" | "DI LUAR">("DI DALAM");
  const [activity, setActivity] = React.useState<any>(null);
  const [gpsStatus, setGpsStatus] = React.useState<"AKTIF" | "OFFLINE" | "TIDAK AKTIF">("TIDAK AKTIF");
  const [gpsLocation, setGpsLocation] = React.useState<{ lat: number; lng: number } | null>(null);
  const [gpsError, setGpsError] = React.useState<string | null>(null);
  const [duration, setDuration] = React.useState(0);
  const [recentActivities, setRecentActivities] = React.useState<any[]>([]);
  const [newsItems, setNewsItems] = React.useState<any[]>([]);
  const [unreadNews, setUnreadNews] = React.useState(0);
  const [accountRole, setAccountRole] = React.useState<string | null>(null);
  const [dashboardError, setDashboardError] = React.useState<string | null>(null);
  const gpsQueueRef = React.useRef<string[]>([]);
  const isAndroidWebViewRef = React.useRef<boolean>(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    isAndroidWebViewRef.current = !!(window as any).GateOpsAndroid;
    (window as any).onNativeLocationReceived = (lat: number, lng: number) => {
      setGpsLocation({ lat, lng });
      setGpsStatus("AKTIF");
      setGpsError(null);
      // Pelaporan ke server dijalankan oleh native foreground service
      // (GpsForegroundService), sehingga tracking berlanjut di latar belakang
      // meskipun WebView tidak aktif. Di sini hanya update UI real-time.
    };
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (isAndroidWebViewRef.current) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => {
        void navigator.serviceWorker.ready.then(reg => {
          const swReg = reg as ServiceWorkerRegistration & { sync?: { register: (tag: string) => Promise<void> } };
          if (swReg.sync) {
            void swReg.sync.register("gps-sync").catch(() => {});
          }
        });
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    getCurrentAccountRoleAction().then(setAccountRole).catch(() => {
      setDashboardError("Gagal memuat informasi akun. Muat ulang halaman untuk mencoba lagi.");
    });
  }, []);

  const fetchData = React.useCallback(async () => {
    try {
      const [activityRes, recentRes] = await Promise.all([
        getCurrentActivityAction(),
        getRecentActivitiesAction(),
      ]);

      const hasActivityError = activityRes && typeof activityRes === 'object' && 'error' in activityRes;
      const hasRecentError = recentRes && typeof recentRes === 'object' && 'error' in recentRes;

      if (hasActivityError) {
        setDashboardError("Gagal memuat status kehadiran. Data terakhir tetap ditampilkan.");
      } else {
        setDashboardError(null);
      }

      if (!hasActivityError && activityRes && activityRes !== null) {
        const act = activityRes;
        setPresence("DI LUAR");
        setActivity({
          ...act,
          gateName: act.exitGate?.name ?? "Gate",
          occurredAt: act.exitAt,
          personnelAccountId: act.personnelAccountId,
        });
        setDuration(Math.max(0, Math.floor((Date.now() - new Date(act.exitAt).getTime()) / 1000)));
      } else if (!hasActivityError) {
        setPresence("DI DALAM");
        setActivity(null);
        setDuration(0);
      }

      if (hasRecentError) {
        setDashboardError("Gagal memperbarui aktivitas terbaru. Data terakhir tetap ditampilkan.");
      } else if (!hasRecentError && recentRes && Array.isArray(recentRes)) {
        setRecentActivities(recentRes.map((item: any) => ({
          ...item,
          gateName: item.exitGate?.name ?? "Gate",
          occurredAt: item.exitAt ?? item.createdAt,
        })));
      }
    } catch {
      setDashboardError("Tidak dapat memperbarui beranda. Periksa koneksi, lalu coba lagi.");
    }
  }, []);

  const startGpsTracking = React.useCallback(() => {
    if (typeof window === "undefined") return;
    if (isAndroidWebViewRef.current && (window as any).GateOpsAndroid) {
      (window as any).GateOpsAndroid.startBackgroundGps();
      (window as any).__gpsTrackingController = {
        stop: () => {
          try { (window as any).GateOpsAndroid.stopBackgroundGps(); } catch {}
        },
      };
      // Native (GpsForegroundService) menangani pelacakan background + pelaporan
      // ke server secara real-time. Browser geolocation tidak dipakai di Android
      // agar akurasi dan tracking latar belakang tetap berjalan di aplikasi.
      return;
    }
    if ((window as any).__gpsTrackingController) return;

    let watchId: number | null = null;
    let heartbeatId: number | null = null;
    let lastReportAt = 0;
    let inFlight = false;

    const flushQueue = async () => {
      try {
        const raw = localStorage.getItem("gateops_gps_queue");
        const queue = raw ? JSON.parse(raw) : [];
        if (queue.length === 0) return;
        const remaining = [];
        for (const item of queue) {
          const response = await fetch("/api/gps/report", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item),
          });
          if (!response.ok) remaining.push(item);
        }
        if (remaining.length === 0) localStorage.removeItem("gateops_gps_queue");
        else localStorage.setItem("gateops_gps_queue", JSON.stringify(remaining));
      } catch {}
    };

    const sendLocation = async (latitude: number, longitude: number) => {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await fetch("/api/gps/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ permissionState: "GRANTED", latitude, longitude }),
        });
        if (response.ok) {
          lastReportAt = Date.now();
          setGpsError(null);
          await flushQueue();
        } else {
          const payload = await response.json().catch(() => null);
          setGpsError(`Pengiriman GPS gagal (HTTP ${response.status})${payload?.error?.message ? `: ${payload.error.message}` : ""}`);
          await queueLocation({ permissionState: "GRANTED", latitude, longitude });
        }
      } catch {
        await queueLocation({ permissionState: "GRANTED", latitude, longitude });
      } finally {
        inFlight = false;
      }
    };

    const queueLocation = (location: { permissionState: "GRANTED" | "DENIED"; latitude?: number; longitude?: number }) => {
      try {
        const raw = localStorage.getItem("gateops_gps_queue");
        const queue = raw ? JSON.parse(raw) : [];
        queue.push({ ...location, queuedAt: Date.now() });
        localStorage.setItem("gateops_gps_queue", JSON.stringify(queue));
        gpsQueueRef.current = queue;
        if ("serviceWorker" in navigator) {
          void (navigator.serviceWorker as any).ready.then((reg: any) => {
            if (reg.sync) {
              void reg.sync.register("gps-sync").catch(() => {});
            }
          });
        }
      } catch {}
    };

    const reportDenied = async (reason?: string) => {
      if (reason) setGpsError(reason);
      try {
        const response = await fetch("/api/gps/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ permissionState: "DENIED" }),
        });
        if (!response.ok) {
          await queueLocation({ permissionState: "DENIED" });
          const payload = await response.json().catch(() => null);
          setGpsError(`Server menolak laporan GPS (HTTP ${response.status})${payload?.error?.message ? `: ${payload.error.message}` : ""}`);
        }
      } catch {
        await queueLocation({ permissionState: "DENIED" });
        setGpsError("Tidak dapat terhubung ke server GPS.");
      }
    };

    const requestCurrentPosition = () => {
      if (!navigator.geolocation) {
        void reportDenied();
        return;
      }
      navigator.geolocation.getCurrentPosition(
        position => { void sendLocation(position.coords.latitude, position.coords.longitude); },
        error => { void reportDenied(`GPS perangkat gagal (kode ${error.code}): ${error.message}`); },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 }
      );
    };

    if (!navigator.geolocation) {
      void reportDenied();
      return;
    }

    watchId = navigator.geolocation.watchPosition(
      position => { void sendLocation(position.coords.latitude, position.coords.longitude); },
      error => { void reportDenied(`GPS perangkat gagal (kode ${error.code}): ${error.message}`); },
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 30000 }
    );
    requestCurrentPosition();
    heartbeatId = window.setInterval(() => {
      if (Date.now() - lastReportAt >= 45000) {
        requestCurrentPosition();
      }
    }, 30000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        void requestCurrentPosition();
        void flushQueue();
      }
    });

    (window as any).__gpsTrackingController = {
      stop: () => {
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        if (heartbeatId !== null) window.clearInterval(heartbeatId);
        document.removeEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            void requestCurrentPosition();
            void flushQueue();
          }
        });
      },
    };
  }, []);

  const stopGpsTracking = React.useCallback(() => {
    if (typeof window === "undefined") return;
    if (isAndroidWebViewRef.current && (window as any).GateOpsAndroid) {
      try { (window as any).GateOpsAndroid.stopBackgroundGps(); } catch {}
    }
    const controller = (window as any).__gpsTrackingController;
    if (controller?.stop) controller.stop();
    (window as any).__gpsTrackingController = null;
  }, []);

  const fetchGpsStatus = React.useCallback(async () => {
    if (presence !== "DI LUAR" || !activity) return;
    try {
      const res = await fetch(`/api/gps/${activity.personnelAccountId}`);
      const data = await res.json();
      if (!res.ok) { setGpsError(`Gagal membaca status GPS (HTTP ${res.status})`); return; }
      if (data.gps) {
        setGpsStatus(data.gps.status);
        if (data.gps.latitude !== null && data.gps.longitude !== null) {
          setGpsLocation({ lat: data.gps.latitude, lng: data.gps.longitude });
        }
      }
    } catch {}
  }, [presence, activity]);

  React.useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  React.useEffect(() => {
    const loadNews = async () => {
      try {
        const [listRes, countRes] = await Promise.all([
          getNewsListAction({ page: 1, pageSize: 3, published: "published" }),
          getUnreadNewsCountAction(),
        ]);
        if ("data" in listRes) setNewsItems(listRes.data);
        if ("count" in countRes && typeof countRes.count === "number") setUnreadNews(countRes.count as number);
      } catch {}
    };
    loadNews();
    const interval = setInterval(loadNews, 60000);
    return () => clearInterval(interval);
  }, []);

  React.useEffect(() => {
    if ((accountRole === "PERSONEL" || accountRole === "PERSIT") && presence === "DI LUAR") {
      fetchGpsStatus();
      const interval = setInterval(fetchGpsStatus, 15000);
      return () => clearInterval(interval);
    }
  }, [accountRole, presence, activity, fetchGpsStatus]);

  React.useEffect(() => {
    if ((accountRole === "PERSONEL" || accountRole === "PERSIT") && presence === "DI LUAR" && activity) startGpsTracking();
    else stopGpsTracking();
  }, [accountRole, presence, activity, startGpsTracking, stopGpsTracking]);

  React.useEffect(() => {
    if (presence === "DI LUAR" && activity) {
      const interval = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [presence, activity]);

  const formatDurationDisplay = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours} jam ${minutes} menit`;
    return `${minutes} menit`;
  };

  const getGpsStatusLabel = (status: string) => {
    switch (status) {
      case "AKTIF": return "Lokasi aktif (terkirim < 3 menit lalu)";
      case "OFFLINE": return "Lokasi offline (> 3 menit tidak update atau izin ditolak)";
      case "TIDAK AKTIF": return "Belum ada lokasi terkirim";
      default: return "";
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-page-title font-semibold tracking-tight">Beranda</h1>
        <p className="text-sm text-text-secondary">Status kehadiran dan akses cepat</p>
      </div>

      {dashboardError && (
        <div role="status" className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-text-primary">
          {dashboardError}
        </div>
      )}

      <Card className="p-4 sm:p-6">
        <CardContent className="pt-0 pb-0">
          <div className="text-center py-4 sm:py-6">
            <div className="inline-flex items-center gap-3 mb-2">
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center",
                presence === "DI LUAR" ? "bg-warning/10 text-warning border border-warning/20" : "bg-success/10 text-success border border-success/20"
              )}>
                {presence === "DI LUAR" ? <User className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
              </div>
              <span className={cn(
                "text-2xl sm:text-3xl font-bold tracking-tight",
                presence === "DI LUAR" ? "text-warning" : "text-success"
              )}>
                {presence}
              </span>
            </div>

            {presence === "DI LUAR" && activity && (
              <div className="space-y-3 text-left max-w-md mx-auto text-sm">
                <div className="flex items-center gap-2 text-text-secondary">
                  <MapPin className="h-4 w-4" />
                  <span className="font-medium">{activity.gateName}</span>
                </div>
                <div className="flex items-center gap-2 text-text-secondary">
                  <span className="font-medium text-text-primary">Tujuan:</span> {activity.tujuan}
                </div>
                <div className="flex items-center gap-2 text-text-secondary">
                  <span className="font-medium text-text-primary">Keperluan:</span> {activity.keperluan}
                </div>
                <div className="flex items-center gap-2 text-text-secondary">
                  <Clock className="h-4 w-4" />
                  <span className="font-medium">Keluar:</span> {formatDateTime(activity.occurredAt)}
                </div>
                <div className="flex items-center gap-2 text-text-secondary">
                  <Clock className="h-5 w-5" />
                  <span className="font-medium">Durasi:</span> {formatDurationDisplay(duration)}
                </div>
                {(accountRole === "PERSONEL" || accountRole === "PERSIT") && (
                  <>
                    <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg border">
                      <Badge variant={
                        gpsStatus === "AKTIF" ? "success" :
                        gpsStatus === "OFFLINE" ? "warning" : "neutral"
                      } className="h-8">
                        GPS: {gpsStatus}
                      </Badge>
                      <span className="text-label-sm text-text-secondary">{getGpsStatusLabel(gpsStatus)}</span>
                    </div>
                    {gpsError && <p role="status" className="text-sm text-destructive">{gpsError}</p>}
                    {gpsLocation && (
                      <div className="flex items-center gap-2 text-text-secondary">
                        <MapPin className="h-5 w-5" />
                        <span className="font-mono text-sm">{gpsLocation.lat.toFixed(6)}, {gpsLocation.lng.toFixed(6)}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {presence === "DI DALAM" && (
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-text-secondary">
                <Activity className="h-4 w-4" />
                <span>Anda berada di dalam. Siap untuk scan keluar.</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Button
          size="lg"
          className="h-12 flex-col items-center gap-1 px-3"
          onClick={() => router.push("/keluar-masuk/scan")}
        >
          <QrCode className="h-5 w-5 mb-1" />
          <span className="text-sm font-medium">
            {presence === "DI DALAM" ? "Scan QR Keluar" : "Scan QR Kembali"}
          </span>
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="h-12 flex-col items-center gap-1 px-3"
          onClick={() => router.push("/keluar-masuk/riwayat")}
        >
          <History className="h-5 w-5 mb-1" />
          <span className="text-sm font-medium">Riwayat Saya</span>
        </Button>
      </div>

      <Card className="p-4 sm:p-6">
        <CardContent className="pt-0 pb-0">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <Activity className="h-4 w-4" /> Aktivitas Terbaru
            </h2>
            <Button size="sm" asChild variant="ghost">
              <Link href="/keluar-masuk/riwayat">Lihat Semua <ArrowRight className="ml-1 h-3 w-3" /></Link>
            </Button>
          </div>
          {recentActivities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <Activity className="h-8 w-8 text-text-tertiary mb-2" />
              <p className="text-sm text-text-secondary">Belum ada aktivitas.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivities.slice(0, 3).map(act => (
                <div key={act.id} className="p-3 rounded-lg border border-border bg-background/50">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={act.type === "KELUAR" ? "warning" : "neutral"} className="h-7">
                        {act.type === "KELUAR" ? "KELUAR" : "KEMBALI"}
                      </Badge>
                      <span className="text-xs font-medium text-text-primary">{act.gateName}</span>
                    </div>
                    <span className="text-[11px] text-text-tertiary">{formatDateTime(act.occurredAt)}</span>
                  </div>
                  {act.type === "KELUAR" && (
                    <div className="mt-1 text-label-sm text-text-secondary">
                      Tujuan: {act.tujuan} &bull; Keperluan: {act.keperluan}
                    </div>
                  )}
                  {act.type === "KEMBALI" && act.durationSeconds && (
                    <div className="mt-1 text-label-sm text-text-secondary">
                      Durasi di luar: {formatDurationDisplay(act.durationSeconds)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="p-4 sm:p-6">
        <CardContent className="pt-0 pb-0">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <Newspaper className="h-4 w-4" /> Berita &amp; Pengumuman
            </h2>
            <div className="flex items-center gap-2">
              {unreadNews > 0 && <Badge variant="warning">{unreadNews} belum dibaca</Badge>}
              <Button size="sm" asChild variant="ghost">
                <Link href="/berita">Lihat Semua <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            </div>
          </div>
          {newsItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <Bell className="h-8 w-8 text-text-tertiary mb-2" />
              <p className="text-sm text-text-secondary">Belum ada berita.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {newsItems.slice(0, 3).map(item => (
                <div key={item.id} className="p-3 rounded-lg border border-border bg-background/50">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={item.isRead ? "neutral" : "accent"} className="h-7">
                        {item.isRead ? "Sudah dibaca" : "Belum dibaca"}
                      </Badge>
                      <span className="text-xs font-medium text-text-primary">{item.title}</span>
                    </div>
                    <span className="text-[11px] text-text-tertiary">{formatDateTime(item.createdAt)}</span>
                  </div>
                  {item.excerpt && <p className="mt-1 line-clamp-2 text-label-sm text-text-secondary">{item.excerpt}</p>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
