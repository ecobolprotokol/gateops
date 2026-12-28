"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ArrowLeft, Clock, MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { getActivityListAction } from "@/app/actions/activity";

interface RiwayatPageProps {
  searchParams: Promise<{ page?: string }>;
}

export default function RiwayatPage({ searchParams: _searchParams }: RiwayatPageProps) {
  const router = useRouter();
  const [activities, setActivities] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const pageSize = 25;

  const fetchActivities = React.useCallback(async () => {
    setLoading(true);
    try {
      const result = await getActivityListAction({ page, pageSize });
      if (result && "error" in result) throw new Error(result.error);
      setLoadError(false);
      setActivities(result.data.map(act => ({
        ...act,
        type: act.status === "AKTIF" ? "KELUAR" : "KEMBALI",
        gateName: act.exitGate?.name ?? "Gate",
        occurredAt: act.exitAt,
      })));
      setTotal(result.total);
      setTotalPages(Math.max(1, Math.ceil(result.total / pageSize)));
    } catch {
      // Keep previously loaded activities visible when a refresh fails.
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [page]);

  React.useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const handleBack = () => {
    router.push("/beranda");
  };

  const formatDurationDisplay = (seconds: number | null) => {
    if (!seconds) return "-";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours} jam ${minutes} menit`;
    return `${minutes} menit`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={handleBack} aria-label="Kembali ke Beranda">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Riwayat Saya</h1>
          <p className="text-text-secondary mt-1">Riwayat keluar-masuk pribadi</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-0">
          {loadError && (
            <div className="mb-4 flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between" role="alert">
              <span>Riwayat belum berhasil diperbarui. {activities.length > 0 ? "Data terakhir tetap ditampilkan." : "Periksa koneksi, lalu coba lagi."}</span>
              <Button type="button" size="sm" variant="outline" onClick={fetchActivities} disabled={loading} className="shrink-0 border-amber-400 bg-white text-amber-900 hover:bg-amber-100">
                Coba lagi
              </Button>
            </div>
          )}
          {loading && activities.length === 0 ? (
            <div className="space-y-3 p-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 animate-pulse bg-background/50 rounded-[10px]" />
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="h-12 w-12 mx-auto text-text-tertiary mb-4" />
              <p className="text-text-secondary">Belum ada aktivitas.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activities.map(act => (
                <Link
                  key={act.id}
                  href={`/keluar-masuk/riwayat/${act.id}`}
                  className="block rounded-[10px] bg-background/50 p-4 transition-colors hover:bg-background/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        "p-3 rounded-[10px] flex-shrink-0",
                        act.type === "KELUAR" ? "bg-warning/10" : "bg-neutral/10"
                      )}>
                        {act.type === "KELUAR" ? (
                          <MapPin className="h-6 w-6 text-warning" />
                        ) : (
                          <Clock className="h-6 w-6 text-text-secondary" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "font-medium",
                            act.type === "KELUAR" ? "text-warning" : "text-text-primary"
                          )}>
                            {act.type === "KELUAR" ? "Keluar" : "Kembali"}
                          </span>
                          <Badge variant={act.type === "KELUAR" ? "warning" : "neutral"}>
                            {act.type}
                          </Badge>
                        </div>
                        <p className="text-label-sm text-text-secondary mt-1">
                          {act.gateName} &bull; {formatDateTime(act.occurredAt)}
                        </p>
                        {act.type === "KELUAR" && (
                          <div className="mt-1 text-label-sm text-text-secondary">
                            Tujuan: {act.tujuan} &bull; Keperluan: {act.keperluan}
                          </div>
                        )}
                        {act.type === "KEMBALI" && act.durationSeconds && (
                          <div className="mt-1 text-label-sm text-text-secondary">
                            Durasi: {formatDurationDisplay(act.durationSeconds)}
                          </div>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-text-tertiary flex-shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <p className="text-label-sm text-text-secondary">
                Halaman {page} dari {totalPages} &bull; Total {total} data
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}