"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { getActivityByIdAction } from "@/app/actions/activity";

interface ActivityDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function ActivityDetailPage({ params: _params }: ActivityDetailPageProps) {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [activity, setActivity] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const fetchActivity = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getActivityByIdAction(id);
      if (result && "error" in result) throw new Error(result.error);
      if (!result) {
        setActivity(null);
        return;
      }
      setActivity({
        ...result,
        type: result.status === "AKTIF" ? "KELUAR" : "KEMBALI",
        gateName: result.exitGate?.name ?? "Gate",
        occurredAt: result.exitAt,
        returnGateName: result.returnGate?.name,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail aktivitas");
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  const handleBack = () => {
    router.push("/keluar-masuk/riwayat");
  };

  const formatDurationDisplay = (seconds: number | null) => {
    if (!seconds) return "-";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours} jam ${minutes} menit`;
    return `${minutes} menit`;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack} aria-label="Kembali">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-page-title font-semibold tracking-tight">Detail Aktivitas</h1>
          </div>
        </div>
        <Card>
          <CardContent className="pt-0 p-6">
            <div className="space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-12 animate-pulse bg-background/50 rounded-[10px]" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack} aria-label="Kembali">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-page-title font-semibold tracking-tight">Detail Aktivitas</h1>
          </div>
        </div>
        <Card>
          <CardContent className="pt-0 p-6 text-center">
            <AlertCircle className="h-12 w-12 mx-auto text-danger mb-4" />
            <h2 className="text-lg font-semibold text-text-primary mb-2">Terjadi kesalahan</h2>
            <p className="text-text-secondary">{error}</p>
            <Button variant="outline" className="mt-4" onClick={fetchActivity}>
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack} aria-label="Kembali">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-page-title font-semibold tracking-tight">Detail Aktivitas</h1>
          </div>
        </div>
        <Card>
          <CardContent className="pt-0 p-6 text-center">
            <p className="text-text-secondary">Aktivitas tidak ditemukan.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isExit = activity.type === "KELUAR" || activity.status === "AKTIF";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={handleBack} aria-label="Kembali ke Riwayat">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Detail Aktivitas</h1>
          <p className="text-text-secondary mt-1">{activity.personnel?.nama || "Aktivitas"}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Informasi Transaksi</CardTitle>
            <Badge variant={isExit ? "warning" : "neutral"}>
              {isExit ? "KELUAR" : "KEMBALI"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <p className="text-label-sm text-text-secondary">Jenis</p>
              <p className={cn("font-medium", isExit ? "text-warning" : "text-success")}>
                {isExit ? "Keluar" : "Kembali"}
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="text-label-sm text-text-secondary">Gate</p>
              <p className="font-medium">{activity.gateName || "-"}</p>
            </div>
            <div className="space-y-1.5">
              <p className="text-label-sm text-text-secondary">Waktu</p>
              <p className="font-medium">{formatDateTime(activity.occurredAt)}</p>
            </div>
            {activity.durationSeconds && (
              <div className="space-y-1.5">
                <p className="text-label-sm text-text-secondary">Durasi</p>
                <p className="font-medium">{formatDurationDisplay(activity.durationSeconds)}</p>
              </div>
            )}
          </div>

          {isExit && (
            <div className="border-t pt-4">
              <h3 className="font-medium mb-3">Detail Keluar</h3>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <p className="text-label-sm text-text-secondary">Tujuan</p>
                  <p>{activity.tujuan || "-"}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-label-sm text-text-secondary">Keperluan</p>
                  <p>{activity.keperluan || "-"}</p>
                </div>
              </div>
            </div>
          )}

          {!isExit && activity.returnGateName && (
            <div className="border-t pt-4">
              <h3 className="font-medium mb-3">Detail Kembali</h3>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <p className="text-label-sm text-text-secondary">Gate Kembali</p>
                  <p>{activity.returnGateName}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-label-sm text-text-secondary">Durasi Luar</p>
                  <p className="font-medium">{formatDurationDisplay(activity.durationSeconds)}</p>
                </div>
              </div>
            </div>
          )}

          <div className="border-t pt-4">
            <h3 className="font-medium mb-3">Identitas Akun</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-label-sm text-text-secondary">Nama</p>
                <p className="font-medium">{activity.personnel?.nama || "-"}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-label-sm text-text-secondary">NRP</p>
                <p>{activity.personnel?.nrp || (activity.personnel?.role === "PERSIT" ? "Akun Keluarga" : "-")}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-label-sm text-text-secondary">Pangkat</p>
                <p>{activity.personnel?.pangkat || "-"}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-label-sm text-text-secondary">Jabatan</p>
                <p>{activity.personnel?.jabatan || "-"}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}