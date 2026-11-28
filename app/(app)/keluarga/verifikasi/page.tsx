import { getPersitLinkListAction } from "@/app/actions/persit";
import { approvePersitLinkAction, rejectPersitLinkAction, deletePersitAccountAction } from "@/app/actions/persit";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PersitVerificationPageProps {
  searchParams: Promise<{ status?: string; page?: string }>;
}

export default async function PersitVerificationPage({ searchParams }: PersitVerificationPageProps) {
  const params = await searchParams;
  const status = (params.status as "MENUNGGU" | "DISETUJUI" | "DITOLAK" | "ALL") || "MENUNGGU";
  const page = parseInt(params.page || "1", 10);

  const result = await getPersitLinkListAction({ status, page, pageSize: 25 });
  const data = "data" in result ? result.data : [];
  const total = "data" in result ? result.total : 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Verifikasi Pengaitan Persit</h1>
          <p className="text-text-secondary mt-1">Kelola pengajuan pengaitan keluarga</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Daftar Pengajuan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Select value={status} onValueChange={value => {
              const url = new URL(window.location.href);
              url.searchParams.set("status", value);
              url.searchParams.set("page", "1");
              window.location.href = url.toString();
            }}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MENUNGGU">Menunggu</SelectItem>
                <SelectItem value="DISETUJUI">Disetujui</SelectItem>
                <SelectItem value="DITOLAK">Ditolak</SelectItem>
                <SelectItem value="ALL">Semua</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Persit</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>NRP Diajuakan</TableHead>
                  <TableHead>Waktu Pengajuan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-text-secondary">
                      Tidak ada pengajuan.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map(link => (
                    <TableRow key={link.persitAccountId}>
                      <TableCell className="font-medium">{link.persit.nama}</TableCell>
                      <TableCell>{link.persit.username}</TableCell>
                      <TableCell>{link.requestedNrp}</TableCell>
                      <TableCell className="text-label-sm text-text-secondary">{formatDateTime(link.createdAt)}</TableCell>
                      <TableCell>
                        <Badge variant={
                          link.status === "MENUNGGU" ? "warning" :
                          link.status === "DISETUJUI" ? "success" : "danger"
                        }>
                          {link.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {link.status === "MENUNGGU" && link.personnelAccountId && (
                          <Button size="sm" onClick={async () => { /* approve */ }}>Setujui</Button>
                        )}
                        {link.status === "MENUNGGU" && !link.personnelAccountId && (
                          <Button size="sm" variant="outline" disabled>
                            NRP tidak ditemukan
                          </Button>
                        )}
                        {link.status === "MENUNGGU" && (
                          <Button size="sm" variant="outline" onClick={async () => { /* reject */ }}>Tolak</Button>
                        )}
                        {(link.status === "DISETUJUI" || link.status === "DITOLAK") && (
                          <Button size="sm" variant="destructive" onClick={async () => { /* delete */ }}>
                            {link.status === "DISETUJUI" ? "Cabut & Hapus" : "Hapus"}
                          </Button>
                        )}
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
              baseUrl="/keluarga/verifikasi"
              searchParams={{ status }}
            />
          )}
        </CardContent></Card>
    </div>
  );
}