import { getDashboardStatsAction, getRecentActivitiesAction, getActiveActivitiesAction } from "@/app/actions/activity";
import { getGpsListAction } from "@/app/actions/gps";
import { getPendingRegistrationsAction } from "@/app/actions/personnel";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";

export default async function KomandoDashboard() {
  const [statsResult, recentActivitiesResult, activeActivitiesResult, gpsResult, pendingResult] = await Promise.all([
    getDashboardStatsAction(),
    getRecentActivitiesAction(),
    getActiveActivitiesAction(),
    getGpsListAction(),
    getPendingRegistrationsAction(),
  ]);

  // Server actions return raw arrays/objects on success and { error } on failure.
  const stats = (statsResult && !("error" in statsResult) ? statsResult : { total: 0, diDalam: 0, diLuar: 0, pendingApproval: 0 }) as { total: number; diDalam: number; diLuar: number; pendingApproval: number };
  const recentActivities = Array.isArray(recentActivitiesResult) ? recentActivitiesResult : [];
  const activeActivities = Array.isArray(activeActivitiesResult) ? activeActivitiesResult : [];
  const gpsData = Array.isArray(gpsResult) ? gpsResult : [];
  const pendingCount = Array.isArray(pendingResult) ? pendingResult.length : 0;

  const stats_cards = [
    { label: "Total Personel", value: stats.total },
    { label: "DI DALAM", value: stats.diDalam },
    { label: "DI LUAR", value: stats.diLuar },
    { label: "Menunggu Persetujuan", value: pendingCount },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">Dashboard Komando</h1>
        <p className="mt-1 text-text-secondary">Ringkasan kehadiran dan aktivitas personel</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats_cards.map(card => (
          <Card key={card.label}>
            <CardTitle className="text-label-sm font-medium text-text-secondary">{card.label}</CardTitle>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-text-primary">{card.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personel DI LUAR</CardTitle>
          </CardHeader>
          <CardContent>
            {activeActivities.length === 0 ? (
              <p className="py-8 text-center text-text-secondary">Belum ada personel DI LUAR.</p>
            ) : (
              <ul className="divide-y divide-border">
                {activeActivities.slice(0, 10).map(activity => (
                  <li key={activity.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary">{activity.personnel.nama}</p>
                      <p className="text-label-sm text-text-secondary">
                        {activity.personnel.nrp} &middot; {activity.personnel.pangkat} {activity.personnel.jabatan}
                      </p>
                      <p className="text-label-sm text-text-secondary">
                        {activity.exitGate.name} &middot; {activity.tujuan} &middot; {activity.keperluan}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-label-sm text-text-secondary">{formatDateTime(activity.exitAt)}</p>
                      <Badge variant="warning" className="mt-1">AKTIF</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Aktivitas Terbaru</CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <p className="py-8 text-center text-text-secondary">Belum ada aktivitas.</p>
            ) : (
              <ul className="divide-y divide-border">
                {recentActivities.slice(0, 10).map(activity => (
                  <li key={activity.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary">{activity.personnel.nama}</p>
                      <p className="text-label-sm text-text-secondary">
                        {activity.personnel.nrp} &middot; {activity.type === "KELUAR" ? "Keluar" : "Kembali"} via {activity.exitGate.name}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-label-sm text-text-secondary">{formatDateTime(activity.status === "AKTIF" ? activity.exitAt : activity.returnAt ?? activity.exitAt)}</p>
                      <Badge variant={activity.type === "KELUAR" ? "warning" : "neutral"} className="mt-1">
                        {activity.type === "KELUAR" ? "KELUAR" : "KEMBALI"}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>GPS Tracking - Personel Di Luar</CardTitle>
        </CardHeader>
        <CardContent>
          {gpsData.length === 0 ? (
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
                        {gps.latitude !== null && gps.latitude !== undefined && gps.longitude !== null && gps.longitude !== undefined ? (
                          <>
                            <p className="font-mono text-sm">{Number(gps.latitude).toFixed(6)}, {Number(gps.longitude).toFixed(6)}</p>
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