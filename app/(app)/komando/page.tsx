import { getDashboardStatsAction, getRecentActivitiesAction, getActiveActivitiesAction } from "@/app/actions/activity";
import { getGpsListAction } from "@/app/actions/gps";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-2 rounded-xl bg-[#F7F7F8] p-3 sm:p-4">
      <p className="text-xs font-medium leading-relaxed text-[#636366]">{label}</p>
      <p className="text-2xl font-semibold tabular-nums tracking-tight text-[#1C1C1E]">{value}</p>
    </div>
  );
}

export default async function KomandoDashboard() {
  const [statsResult, recentActivitiesResult, activeActivitiesResult, gpsResult] = await Promise.all([
    getDashboardStatsAction(), getRecentActivitiesAction(), getActiveActivitiesAction(), getGpsListAction(),
  ]);
  const emptyStats = { total: 0, diDalam: 0, diLuar: 0, pendingApproval: 0, persitTotal: 0, persitDiDalam: 0, persitDiLuar: 0, persitPending: 0 };
  const stats = (statsResult && !("error" in statsResult) ? { ...emptyStats, ...statsResult } : emptyStats);
  const recentActivities = Array.isArray(recentActivitiesResult) ? recentActivitiesResult : [];
  const activeActivities = Array.isArray(activeActivitiesResult) ? activeActivitiesResult : [];
  const gpsData = Array.isArray(gpsResult) ? gpsResult : [];
  const failedSections = [
    !statsResult || "error" in statsResult ? "ringkasan" : null,
    !Array.isArray(recentActivitiesResult) ? "aktivitas terbaru" : null,
    !Array.isArray(activeActivitiesResult) ? "aktivitas aktif" : null,
    !Array.isArray(gpsResult) ? "GPS" : null,
  ].filter(Boolean);

  return (
    <div className="space-y-5 rounded-2xl bg-white p-3 text-[#1C1C1E] sm:p-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight text-[#1C1C1E]">Dashboard Komando</h1>
          <p className="mt-0.5 text-sm text-text-secondary">Ringkasan kehadiran dan aktivitas</p>
        </div>
        <p className="text-xs text-text-tertiary">Data personel dan keluarga dihitung terpisah</p>
      </header>

      {failedSections.length > 0 && (
        <div className="rounded-[8px] border border-warning/30 bg-warning/10 p-3 text-sm text-warning" role="alert">
          Sebagian data dashboard gagal dimuat ({failedSections.join(", ")}). Angka atau daftar yang ditampilkan mungkin belum lengkap. Muat ulang halaman untuk mencoba lagi.
        </div>
      )}

      <section className="space-y-3 rounded-2xl border border-[#E5E5EA] bg-white p-3 sm:p-4">
        <h2 className="text-sm font-semibold text-[#1C1C1E]">Personel</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <SummaryCard label="Total Personel Aktif" value={Number(stats.total)} />
          <SummaryCard label="Di Dalam" value={Number(stats.diDalam)} />
          <SummaryCard label="Di Luar" value={Number(stats.diLuar)} />
          <SummaryCard label="Menunggu Persetujuan" value={Number(stats.pendingApproval)} />
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-[#E5E5EA] bg-white p-3 sm:p-4">
        <h2 className="text-sm font-semibold text-[#1C1C1E]">Keluarga</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <SummaryCard label="Total Akun Keluarga Aktif" value={Number(stats.persitTotal)} />
          <SummaryCard label="Di Dalam" value={Number(stats.persitDiDalam)} />
          <SummaryCard label="Di Luar" value={Number(stats.persitDiLuar)} />
          <SummaryCard label="Menunggu Pengaitan" value={Number(stats.persitPending)} />
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="rounded-2xl border-[#E5E5EA] bg-white shadow-none">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Sedang Di Luar</CardTitle></CardHeader>
          <CardContent>
            {activeActivities.length === 0 ? <p className="py-2 text-sm text-[#636366]">Tidak ada personel atau keluarga yang sedang di luar.</p> : (
              <ul className="divide-y divide-border">
                {activeActivities.slice(0, 6).map(activity => (
                  <li key={activity.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-text-primary">{activity.personnel.nama}</p>
                        <Badge variant={activity.personnel.role === "PERSIT" ? "accent" : "neutral"}>{activity.personnel.role === "PERSIT" ? "KELUARGA" : "PERSONEL"}</Badge>
                      </div>
                      <p className="text-xs text-text-secondary">{activity.personnel.nrp || "Tanpa NRP"} · {activity.exitGate.name}</p>
                      <p className="truncate text-xs text-text-tertiary">{activity.tujuan} · {activity.keperluan}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] text-text-secondary">{formatDateTime(activity.exitAt)}</p>
                      <Badge variant="warning">DI LUAR</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[#E5E5EA] bg-white shadow-none">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Aktivitas Terbaru</CardTitle></CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? <p className="py-2 text-sm text-[#636366]">Belum ada aktivitas.</p> : (
              <ul className="divide-y divide-border">
                {recentActivities.slice(0, 6).map(activity => (
                  <li key={activity.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-text-primary">{activity.personnel.nama}</p>
                        <Badge variant={activity.personnel.role === "PERSIT" ? "accent" : "neutral"}>{activity.personnel.role === "PERSIT" ? "KELUARGA" : "PERSONEL"}</Badge>
                      </div>
                      <p className="text-xs text-text-secondary">{activity.personnel.nrp || "Tanpa NRP"} · {activity.exitGate.name}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] text-text-secondary">{formatDateTime(activity.status === "AKTIF" ? activity.exitAt : activity.returnAt ?? activity.exitAt)}</p>
                      <Badge variant={activity.type === "KELUAR" ? "warning" : "neutral"}>{activity.type === "KELUAR" ? "KELUAR" : "KEMBALI"}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-[#E5E5EA] bg-white shadow-none">
        <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="text-sm">GPS Tracking</CardTitle><Badge variant="neutral">Personel & Keluarga</Badge></div></CardHeader>
        <CardContent>
          {gpsData.length === 0 ? <p className="py-2 text-sm text-[#636366]">Belum ada data GPS Personel maupun Keluarga.</p> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Nama / Kategori</TableHead><TableHead>Status GPS</TableHead><TableHead>Lokasi Terakhir</TableHead><TableHead>Update</TableHead></TableRow></TableHeader>
                <TableBody>
                  {gpsData.slice(0, 8).map(gps => (
                    <TableRow key={gps.personnelId}>
                      <TableCell><p className="text-sm font-medium">{gps.nama}</p><p className="text-xs text-text-secondary">{gps.role === "PERSIT" ? "Keluarga" : `${gps.nrp} · ${gps.pangkat} ${gps.jabatan}`}</p></TableCell>
                      <TableCell><Badge variant={gps.status === "AKTIF" ? "accent" : gps.status === "OFFLINE" ? "warning" : "neutral"}>{gps.status}</Badge></TableCell>
                      <TableCell>{gps.latitude != null && gps.longitude != null ? <><p className="font-mono text-xs">{Number(gps.latitude).toFixed(5)}, {Number(gps.longitude).toFixed(5)}</p><p className="text-xs text-text-secondary">{gps.exitGate}</p></> : <span className="text-xs text-text-secondary">Belum ada lokasi</span>}</TableCell>
                      <TableCell className="text-xs text-text-secondary">{formatDateTime(gps.gpsUpdatedAt)}</TableCell>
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
