import { getPersitLinkListAction } from "@/app/actions/persit";
import { approvePersitLinkAction, rejectPersitLinkAction, deletePersitAccountAction } from "@/app/actions/persit";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { QueryParamSelect } from "@/components/ui/query-filter";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface KeluargaVerificationPageProps {
  searchParams: Promise<{ status?: string; page?: string }>;
}

export default async function KeluargaVerificationPage({ searchParams }: KeluargaVerificationPageProps) {
  const params = await searchParams;
  const status = params.status === "DISETUJUI" || params.status === "DITOLAK" || params.status === "ALL" ? params.status : "MENUNGGU";
  const parsedPage = Number.parseInt(params.page || "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const result = await getPersitLinkListAction({ status, page, pageSize: 25 });
  const data = "data" in result ? result.data : [];
  const total = "data" in result ? result.total : 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Verifikasi Pengaitan Keluarga</h1>
          <p className="text-text-secondary mt-1">Kelola pengajuan pengaitan keluarga</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Daftar Pengajuan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <QueryParamSelect name="status" value={status} className="w-[200px]" options={[{ value: "MENUNGGU", label: "Menunggu" }, { value: "DISETUJUI", label: "Disetujui" }, { value: "DITOLAK", label: "Ditolak" }, { value: "ALL", label: "Semua" }]} />
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Keluarga</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>NRP Diajukan</TableHead>
                  <TableHead>Personel Cocok</TableHead>
                  <TableHead>Waktu Pengajuan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-text-secondary">
                      Belum ada pengajuan.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map(link => (
                    <TableRow key={link.persitAccountId}>
                      <TableCell className="font-medium">{link.persit.nama}</TableCell>
                      <TableCell>{link.persit.username}</TableCell>
                      <TableCell>{link.requestedNrp}</TableCell>
                      <TableCell>{link.personnel ? <span><span className="font-medium">{link.personnel.nama}</span><span className="block text-xs text-text-secondary">{link.personnel.nrp} · {link.personnel.pangkat ?? "—"}</span></span> : <span className="text-text-secondary">Belum ditemukan</span>}</TableCell>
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
                        {link.status === "MENUNGGU" && link.personnel && (
                          <form action={async () => { "use server"; await approvePersitLinkAction(link.persitAccountId); }}><Button size="sm" type="submit">Setujui</Button></form>
                        )}
                        {link.status === "MENUNGGU" && !link.personnel && (
                          <Button size="sm" variant="outline" disabled>
                            NRP tidak ditemukan
                          </Button>
                        )}
                        {link.status === "MENUNGGU" && (
                          <form action={async () => { "use server"; await rejectPersitLinkAction(link.persitAccountId); }}><Button size="sm" variant="outline" type="submit">Tolak</Button></form>
                        )}
                        {(link.status === "DISETUJUI" || link.status === "DITOLAK") && (
                          <form action={async () => { "use server"; await deletePersitAccountAction(link.persitAccountId); }}><Button size="sm" variant="destructive" type="submit">{link.status === "DISETUJUI" ? "Cabut & Hapus" : "Hapus"}</Button></form>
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