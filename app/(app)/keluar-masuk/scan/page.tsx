"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime } from "@/lib/format";
import jsQR from "jsqr";
import { cn } from "@/lib/utils";
import { QrCode, MapPin, Clock, AlertCircle, CheckCircle, XCircle, Loader2, ArrowLeft, Camera } from "lucide-react";
import { getCurrentActivityAction } from "@/app/actions/activity";

interface ScanPageProps {
  searchParams: Promise<{}>;
}

export default function ScanPage({ searchParams: _searchParams }: ScanPageProps) {
  const router = useRouter();
  const [presence, setPresence] = React.useState<"DI DALAM" | "DI LUAR">("DI DALAM");
  const [activity, setActivity] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);
  const [scanStep, setScanStep] = React.useState<"form" | "camera">("form");
  const [formData, setFormData] = React.useState({ tujuan: "", keperluan: "" });
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});
  const [scanError, setScanError] = React.useState("");
  const [cameraStream, setCameraStream] = React.useState<MediaStream | null>(null);
  const [showCamera, setShowCamera] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const scanIntervalRef = React.useRef<NodeJS.Timeout | null>(null);
  const scanCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const scanCtxRef = React.useRef<CanvasRenderingContext2D | null>(null);
  const lastScanTimeRef = React.useRef<number>(0);
  const SCAN_INTERVAL_MS = 200;
  const SCAN_MAX_WIDTH = 640;

  const fetchPresence = React.useCallback(async () => {
    try {
      const res = await getCurrentActivityAction();
      const hasError = res && typeof res === 'object' && 'error' in res;
      
      if (!hasError && res && res !== null) {
        const act = res;
        setPresence("DI LUAR");
        setActivity({
          ...act,
          gateName: act.exitGate?.name ?? "Gate",
          occurredAt: act.exitAt ?? act.createdAt,
          personnelAccountId: act.personnelAccountId,
        });
      } else {
        setPresence("DI DALAM");
        setActivity(null);
      }
    } catch {}
  }, []);

  React.useEffect(() => {
    fetchPresence();
    const interval = setInterval(fetchPresence, 15000);
    return () => clearInterval(interval);
  }, [fetchPresence]);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.tujuan.trim()) errors.tujuan = "Tujuan wajib diisi";
    else if (formData.tujuan.trim().length > 150) errors.tujuan = "Tujuan maksimal 150 karakter";
    if (!formData.keperluan.trim()) errors.keperluan = "Keperluan wajib diisi";
    else if (formData.keperluan.trim().length > 255) errors.keperluan = "Keperluan maksimal 255 karakter";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      setScanStep("camera");
      window.setTimeout(() => { void startCamera(); }, 150);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        startQrScanning();
      }
    } catch (err) {
      setScanError("Gagal membuka kamera. Periksa izin kamera.");
      setShowCamera(false);
      setScanStep("form");
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    if (scanIntervalRef.current) {
      clearTimeout(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    scanCanvasRef.current = null;
    scanCtxRef.current = null;
    lastScanTimeRef.current = 0;
    setShowCamera(false);
  };

  const startQrScanning = () => {
    if (!videoRef.current) return;

    const canvas = scanCanvasRef.current ?? document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    scanCanvasRef.current = canvas;
    scanCtxRef.current = context;

    let lastVideoWidth = 0;
    let lastVideoHeight = 0;

    const scan = () => {
      if (!videoRef.current || !scanCtxRef.current || !scanCanvasRef.current) return;
      if (videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
        scanIntervalRef.current = setTimeout(scan, 100);
        return;
      }

      const now = Date.now();
      if (now - lastScanTimeRef.current < SCAN_INTERVAL_MS) {
        scanIntervalRef.current = setTimeout(scan, 100);
        return;
      }

      const videoWidth = videoRef.current.videoWidth;
      const videoHeight = videoRef.current.videoHeight;

      if (videoWidth > 0 && videoHeight > 0 && (videoWidth !== lastVideoWidth || videoHeight !== lastVideoHeight)) {
        lastVideoWidth = videoWidth;
        lastVideoHeight = videoHeight;

        const scale = Math.min(1, SCAN_MAX_WIDTH / videoWidth);
        canvas.width = Math.floor(videoWidth * scale);
        canvas.height = Math.floor(videoHeight * scale);
      }

      if (canvas.width === 0 || canvas.height === 0) {
        scanIntervalRef.current = setTimeout(scan, 100);
        return;
      }

      lastScanTimeRef.current = now;

      try {
        scanCtxRef.current.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const imageData = scanCtxRef.current.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, canvas.width, canvas.height);
        if (code) {
          if (scanIntervalRef.current) {
            clearTimeout(scanIntervalRef.current);
            scanIntervalRef.current = null;
          }
          processScan(code.data);
          return;
        }
      } catch {
        // ignore scan errors, keep scanning
      }

      scanIntervalRef.current = setTimeout(scan, 100);
    };

    scanIntervalRef.current = setTimeout(scan, 100);
  };

  const stopGpsTracking = React.useCallback(() => {
    if (typeof window === "undefined") return;
    if ((window as any).GateOpsAndroid) {
      try { (window as any).GateOpsAndroid.stopBackgroundGps(); } catch {}
    }
    const interval = (window as any).__gpsTrackingInterval;
    if (interval) {
      clearInterval(interval);
      (window as any).__gpsTrackingInterval = null;
    }
  }, []);

  const processScan = async (token: string) => {
    stopCamera();
    setScanError("");
    setLoading(true);

    try {
      const body: any = { token };
      if (presence === "DI DALAM") {
        body.tujuan = formData.tujuan.trim();
        body.keperluan = formData.keperluan.trim();
      }

      const res = await fetch("/api/transactions/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setScanError(data.error?.message || "Scan gagal");
        setScanStep("form");
        setShowCamera(true);
        window.setTimeout(() => { void startCamera(); }, 150);
        return;
      }

      const scanResult = data?.data;
      if (!scanResult || !["KELUAR", "KEMBALI"].includes(scanResult.type)) {
        throw new Error("Respons scan tidak sesuai format.");
      }

      if (scanResult.type === "KELUAR") {
        setPresence("DI LUAR");
        setActivity(scanResult);
        setFormData({ tujuan: "", keperluan: "" });
        // GPS akan dimulai dari Beranda setelah status aktivitas terkonfirmasi.
      } else {
        setPresence("DI DALAM");
        setActivity(null);
        stopGpsTracking();
      }

      setScanStep("form");
      setShowCamera(false);
      // Kembali ke Beranda agar satu tempat saja yang mengelola GPS tracking.
      router.replace("/beranda");
    } catch {
      setScanError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
      setScanStep("form");
      setShowCamera(true);
      window.setTimeout(() => { void startCamera(); }, 150);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    return () => {
      // Kamera hanya aktif selama halaman scan terbuka.
      // GPS tracking sengaja dibiarkan berjalan lintas halaman.
      stopCamera();
    };
  }, []);

  const handleBack = () => {
    router.push("/beranda");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={handleBack} aria-label="Kembali ke Beranda">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Keluar-Masuk</h1>
          <p className="text-text-secondary mt-1">Scan QR Code di gate</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-0">
          <div className="text-center py-8">
            <div className="inline-flex items-center gap-3 mb-4">
              <span className={cn(
                "text-4xl font-bold",
                presence === "DI LUAR" ? "text-warning" : "text-success"
              )}>
                {presence}
              </span>
            </div>
            {presence === "DI LUAR" && activity && (
              <div className="space-y-3 text-left max-w-md mx-auto">
                <div className="flex items-center gap-2 text-text-secondary">
                  <MapPin className="h-5 w-5" />
                  <span>{activity.gateName}</span>
                </div>
                <div className="flex items-center gap-2 text-text-secondary">
                  <span className="font-medium">Tujuan:</span> {activity.tujuan}
                </div>
                <div className="flex items-center gap-2 text-text-secondary">
                  <span className="font-medium">Keperluan:</span> {activity.keperluan}
                </div>
                <div className="flex items-center gap-2 text-text-secondary">
                  <Clock className="h-5 w-5" />
                  <span>Keluar: {formatDateTime(activity.occurredAt)}</span>
                </div>
                <Badge variant="accent" className="w-fit">
                  GPS Tracking: AKTIF
                </Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Button
          size="lg"
          className="h-20"
          onClick={() => {
            setScanError("");
            setShowCamera(true);
            if (presence === "DI DALAM") {
              setScanStep("form");
              setFormData({ tujuan: "", keperluan: "" });
              setFormErrors({});
            } else {
              setScanStep("camera");
              window.setTimeout(() => { void startCamera(); }, 150);
            }
          }}
          disabled={loading}
        >
          {presence === "DI DALAM" ? (
            <>
              <QrCode className="h-6 w-6 mr-2" />
              Scan QR untuk Keluar
            </>
          ) : (
            <>
              <QrCode className="h-6 w-6 mr-2" />
              Scan QR untuk Kembali
            </>
          )}
        </Button>
        <Button size="lg" variant="outline" className="h-20" onClick={() => router.push("/keluar-masuk/riwayat")}>
          Riwayat Saya
        </Button>
      </div>

      {showCamera && (
        <Sheet open={showCamera} onOpenChange={setShowCamera}>
          <SheetContent open={showCamera} onOpenChange={setShowCamera} side="bottom" className="h-[80vh] max-h-[80vh]">
            <SheetHeader>
              <SheetTitle>{presence === "DI DALAM" ? "Scan QR Keluar" : "Scan QR Kembali"}</SheetTitle>
              <SheetDescription>Arahkan kamera ke QR Code di gate</SheetDescription>
            </SheetHeader>
            {scanStep === "camera" && (
            <div className="relative w-full h-[60vh] bg-black rounded-[10px] overflow-hidden">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                autoPlay
                playsInline
                muted
              />
              {scanError && (
                <div className="absolute bottom-4 left-4 right-4 p-3 rounded-[8px] bg-danger/90 text-white text-sm">
                  {scanError}
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-[200px] h-[200px] border-2 border-white/50 rounded-[10px]">
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-2 text-xs text-text-primary">
                    Arahkan QR ke sini
                  </div>
                </div>
              </div>
            </div>
            )}
            {presence === "DI DALAM" && scanStep === "form" && (
              <form onSubmit={handleFormSubmit} className="space-y-4 mt-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tujuan">Tujuan</Label>
                  <Input
                    id="tujuan"
                    value={formData.tujuan}
                    onChange={e => setFormData(prev => ({ ...prev, tujuan: e.target.value }))}
                    placeholder="Masukkan tujuan"
                    error={formErrors.tujuan}
                  />
                  {formErrors.tujuan && <p className="text-sm text-danger">{formErrors.tujuan}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="keperluan">Keperluan</Label>
                  <Input
                    id="keperluan"
                    value={formData.keperluan}
                    onChange={e => setFormData(prev => ({ ...prev, keperluan: e.target.value }))}
                    placeholder="Masukkan keperluan"
                    error={formErrors.keperluan}
                  />
                  {formErrors.keperluan && <p className="text-sm text-danger">{formErrors.keperluan}</p>}
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Lanjut ke Kamera"}
                </Button>
              </form>
            )}
            <SheetFooter>
              <Button variant="outline" className="w-full" onClick={() => { stopCamera(); setShowCamera(false); setScanStep("form"); }}>
                Batal
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}