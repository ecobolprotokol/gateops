import { getActivityListAction } from "@/app/actions/activity";
import { getGateListAction } from "@/app/actions/gate";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { formatDateTime, formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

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
  const status = (params.status as "ALL" | "AKTIF" | "SELESAI") || "ALL";
  const page = parseInt(params.page || "1", 10);

  const [activitiesResult, gatesResult] = await Promise.all([
    getActivityListAction({
      dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
      dateTo: dateTo ? new Date(dateTo).toISOString() : undefined,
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
              <Input type="date" value={dateFrom} onChange={e => {
                const url = new URL(window.location.href);
                if (e.target.value) url.searchParams.set("dateFrom", e.target.value);
                else url.searchParams.delete("dateFrom");
                url.searchParams.set("page", "1");
                window.location.href = url.toString();
              }} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Tanggal Akhir</label>
              <Input type="date" value={dateTo} onChange={e => {
                const url = new URL(window.location.href);
                if (e.target.value) url.searchParams.set("dateTo", e.target.value);
                else url.searchParams.delete("dateTo");
                url.searchParams.set("page", "1");
                window.location.href = url.toString();
              }} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Nama</label>
              <Input placeholder="Nama" value={name} onChange={e => {
                const url = new URL(window.location.href);
                if (e.target.value) url.searchParams.set("name", e.target.value);
                else url.searchParams.delete("name");
                url.searchParams.set("page", "1");
                window.location.href = url.toString();
              }} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">NRP</label>
              <Input placeholder="NRP" value={nrp} onChange={e => {
                const url = new URL(window.location.href);
                if (e.target.value) url.searchParams.set("nrp", e.target.value);
                else url.searchParams.delete("nrp");
                url.searchParams.set("page", "1");
                window.location.href = url.toString();
              }} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Gate</label>
              <Select value={gateId} onValueChange={value => {
                const url = new URL(window.location.href);
                if (value) url.searchParams.set("gateId", value);
                else url.searchParams.delete("gateId");
                url.searchParams.set("page", "1");
                window.location.href = url.toString();
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua Gate" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Semua Gate</SelectItem>
                  {gates.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Tujuan</label>
              <Input placeholder="Tujuan" value={tujuan} onChange={e => {
                const url = new URL(window.location.href);
                if (e.target.value) url.searchParams.set("tujuan", e.target.value);
                else url.searchParams.delete("tujuan");
                url.searchParams.set("page", "1");
                window.location.href = url.toString();
              }} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Status</label>
              <Select value={status} onValueChange={value => {
                const url = new URL(window.location.href);
                if (value !== "ALL") url.searchParams.set("status", value);
                else url.searchParams.delete("status");
                url.searchParams.set("page", "1");
                window.location.href = url.toString();
              }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua</SelectItem>
                  <SelectItem value="AKTIF">AKTIF</SelectItem>
                  <SelectItem value="SELESAI">SELESAI</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">&nbsp;</label>
              <Button variant="outline" onClick={() => window.location.href = "/riwayat"}>
                Reset Filter
              </Button>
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
                    <TableCell colSpan={9} className="text-center py-8 text-text-secondary">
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