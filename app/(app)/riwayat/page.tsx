import { getActivityListAction } from "@/app/actions/activity";
import { getGateListAction } from "@/app/actions/gate";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { QueryParamInput, QueryParamSelect } from "@/components/ui/query-filter";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { formatDateTime, formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import Link from "next/link";

function toIsoDate(value?: string): string | undefined {
  if (!value || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? undefined : date.toISOString();
}

interface HistoryPageProps {
  searchParams: Promise<{ 
    dateFrom?: string; 
    dateTo?: string; 
    name?: string; 
    nrp?: string; 
    gateId?: string; 
    tujuan?: string; 
    status?: string; 
    page?: string 
  }>;
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const params = await searchParams;
  const dateFrom = params.dateFrom || "";
  const dateTo = params.dateTo || "";
  const name = params.name || "";
  const nrp = params.nrp || "";
  const gateId = params.gateId || "";
  const tujuan = params.tujuan || "";
  const status = params.status === "AKTIF" || params.status === "SELESAI" ? params.status : "ALL";
  const parsedPage = Number.parseInt(params.page || "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [activitiesResult, gatesResult] = await Promise.all([
    getActivityListAction({
      dateFrom: toIsoDate(dateFrom),
      dateTo: toIsoDate(dateTo),
      name,
      nrp,
      gateId,
      tujuan,
      status,
      page,
      pageSize: 25,
    }),
    getGateListAction({ status: "ALL", pageSize: 1000 }),
  ]);

  const activities = "data" in activitiesResult ? activitiesResult.data : [];
  const total = "data" in activitiesResult ? activitiesResult.total : 0;
  const totalPages = Math.ceil(total / 25);
  const gates = "data" in gatesResult ? gatesResult.data : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Riwayat Aktivitas</h1>
          <p className="text-text-secondary mt-1">Filter dan telusuri riwayat keluar-masuk personel</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Filter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Tanggal Mulai</label>
              <QueryParamInput type="date" name="dateFrom" value={dateFrom} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Tanggal Akhir</label>
              <QueryParamInput type="date" name="dateTo" value={dateTo} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Nama</label>
              <QueryParamInput name="name" placeholder="Nama" value={name} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">NRP</label>
              <QueryParamInput name="nrp" placeholder="NRP" value={nrp} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Gate</label>
              <QueryParamSelect name="gateId" value={gateId} options={[{ value: "", label: "Semua Gate" }, ...gates.map(g => ({ value: g.id, label: g.name }))]} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Tujuan</label>
              <QueryParamInput name="tujuan" placeholder="Tujuan" value={tujuan} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Status</label>
              <QueryParamSelect name="status" value={status} options={[{ value: "ALL", label: "Semua" }, { value: "AKTIF", label: "AKTIF" }, { value: "SELESAI", label: "SELESAI" }]} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">&nbsp;</label>
              <Link href="/riwayat"><Button variant="outline">Reset Filter</Button></Link>
            </div>
          </div>
        </CardContent></Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Hasil ({total})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Personel</TableHead>
                  <TableHead>Gate Keluar</TableHead>
                  <TableHead>Gate Kembali</TableHead>
                  <TableHead>Waktu Keluar</TableHead>
                  <TableHead>Waktu Kembali</TableHead>
                  <TableHead>Tujuan / Keperluan</TableHead>
                  <TableHead>Durasi</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-text-secondary">
                      Belum ada aktivitas.
                    </TableCell>
                  </TableRow>
                ) : (
                  activities.map(activity => (
                    <TableRow key={activity.id}>
                      <TableCell>
                        <p className="font-medium">{activity.personnel.nama}</p>
                        <p className="text-label-sm text-text-secondary">{activity.personnel.nrp}</p>
                      </TableCell>
                      <TableCell>{activity.exitGate.name}</TableCell>
                      <TableCell>{activity.returnGate?.name || "-"}</TableCell>
                      <TableCell className="text-label-sm">{formatDateTime(activity.exitAt)}</TableCell>
                      <TableCell className="text-label-sm">{activity.returnAt ? formatDateTime(activity.returnAt) : "-"}</TableCell>
                      <TableCell>
                        <p className="text-sm">{activity.tujuan}</p>
                        <p className="text-label-sm text-text-secondary">{activity.keperluan}</p>
                      </TableCell>
                      <TableCell>{activity.durationSeconds ? formatDuration(activity.durationSeconds) : "-"}</TableCell>
                      <TableCell>
                        <Badge variant={activity.status === "AKTIF" ? "warning" : "neutral"}>
                          {activity.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              baseUrl="/riwayat"
              searchParams={{ dateFrom, dateTo, name, nrp, gateId, tujuan, status }}
            />
          )}
        </CardContent></Card>
    </div>
  );
}