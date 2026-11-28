import { getDashboardStatsAction, getRecentActivitiesAction, getActiveActivitiesAction } from "@/app/actions/activity";
import { getGpsListAction } from "@/app/actions/gps";
import { getPendingRegistrationsAction } from "@/app/actions/personnel";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatDateTime, formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function KomandoDashboard() {
  const [statsResult, recentActivitiesResult, activeActivitiesResult, gpsResult, pendingResult] = await Promise.all([
    getDashboardStatsAction(),
    getRecentActivitiesAction(),
    getActiveActivitiesAction(),
    getGpsListAction(),
    getPendingRegistrationsAction(),
  ]);

  const stats = ("data" in statsResult ? statsResult.data : { total: 0, diDalam: 0, diLuar: 0, pendingApproval: 0 }) as { total: number; diDalam: number; diLuar: number; pendingApproval: number };
  const recentActivities = ("data" in recentActivitiesResult ? recentActivitiesResult.data : []) as any[];
  const activeActivities = ("data" in activeActivitiesResult ? activeActivitiesResult.data : []) as any[];
  const gpsData = ("data" in gpsResult ? gpsResult.data : []) as any[];
  const pendingCount = Array.isArray(pendingResult) ? pendingResult.length : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Dashboard Komando</h1>
          <p className="text-text-secondary mt-1">Ringkasan kehadiran dan aktivitas personel</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-text-secondary">Total Personel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-text-primary">{stats.total}</div>
            <p className="text-xs text-text-secondary">AKTIF & DISETUJUI</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-text-secondary">DI DALAM</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-success">{stats.diDalam}</div>
            <p className="text-xs text-text-secondary">Sedang di dalam area</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-text-secondary">DI LUAR</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-warning">{stats.diLuar}</div>
            <p className="text-xs text-text-secondary">Sedang di luar area</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-text-secondary">Menunggu Persetujuan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-warning">{pendingCount}</div>
            <p className="text-xs text-text-secondary">Pendaftaran personel</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personel DI LUAR</CardTitle>
          </CardHeader>
          <CardContent>
            {activeActivities.length === 0 ? (
              <p className="text-text-secondary text-center py-8">Belum ada personel DI LUAR.</p>
            ) : (
              <div className="space-y-3">
                {activeActivities.slice(0, 10).map(activity => (
                  <div key={activity.id} className="flex items-center justify-between p-3 rounded-[10px] bg-background/50">
                    <div>
                      <p className="font-medium text-text-primary">{activity.personnel.nama}</p>
                      <p className="text-label-sm text-text-secondary">{activity.personnel.nrp} • {activity.personnel.pangkat} {activity.personnel.jabatan}</p>
                      <p className="text-label-sm text-text-secondary">{activity.exitGate.name} • {activity.tujuan} • {activity.keperluan}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-label-sm text-text-secondary">{formatDateTime(activity.exitAt)}</p>
                      <Badge variant="warning">AKTIF</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Aktivitas Terbaru</CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <p className="text-text-secondary text-center py-8">Belum ada aktivitas.</p>
            ) : (
              <div className="space-y-3">
                {recentActivities.slice(0, 10).map(activity => (
                  <div key={activity.id} className="flex items-center justify-between p-3 rounded-[10px] bg-background/50">
                    <div>
                      <p className="font-medium text-text-primary">{activity.personnel.nama}</p>
                      <p className="text-label-sm text-text-secondary">{activity.personnel.nrp} • {activity.type === "KELUAR" ? "Keluar" : "Kembali"} via {activity.exitGate.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-label-sm text-text-secondary">{formatDateTime(activity.createdAt)}</p>
                      <Badge variant={activity.type === "KELUAR" ? "warning" : "neutral"}>{activity.type === "KELUAR" ? "KELUAR" : "KEMBALI"}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>GPS Tracking - Personel DI LUAR</CardTitle>
        </CardHeader>
        <CardContent>
          {gpsData.length === 0 ? (
            <p className="text-text-secondary text-center py-8">Tidak ada data GPS.</p>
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
                        <p className="text-label-sm text-text-secondary">{gps.nrp} • {gps.pangkat} {gps.jabatan}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          gps.status === "AKTIF" ? "accent" :
                          gps.status === "OFFLINE" ? "warning" : "neutral"
                        }>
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
        </CardContent></Card>
    </div>
  );
}