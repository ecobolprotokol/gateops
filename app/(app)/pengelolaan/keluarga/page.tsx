import { getPersitAccountListAction } from "@/app/actions/persit";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { QueryParamInput, QueryParamSelect } from "@/components/ui/query-filter";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";

interface PersitPageProps {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}

export default async function PersitDataPage({ searchParams }: PersitPageProps) {
  const params = await searchParams;
  const search = params.search || "";
  const status = params.status === "AKTIF" || params.status === "NONAKTIF" ? params.status : "ALL";
  const parsedPage = Number.parseInt(params.page || "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const result = await getPersitAccountListAction({ search, status, page, pageSize: 25 });
  const data = "data" in result ? result.data : [];
  const total = "data" in result ? result.total : 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="min-w-0">
        <h1 className="text-page-title font-semibold tracking-tight">Data Keluarga</h1>
        <p className="mt-1 text-sm text-text-secondary">Kelola akun keluarga, hubungan dengan personel, dan status kehadiran.</p>
      </div>

      <Card>
        <CardHeader className="gap-1 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Daftar Keluarga</CardTitle>
            <span className="text-xs text-text-secondary">{total.toLocaleString("id-ID")} data</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <QueryParamInput name="search" placeholder="Cari nama atau username keluarga..." value={search} />
            <QueryParamSelect name="status" value={status} options={[
              { value: "ALL", label: "Semua status" },
              { value: "AKTIF", label: "Aktif" },
              { value: "NONAKTIF", label: "Nonaktif" },
            ]} />
          </div>

          <div className="hidden md:block">
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Keluarga</TableHead>
                    <TableHead>Username</TableHead>
                    <TableHead>NRP Personel</TableHead>
                    <TableHead>Personel Terhubung</TableHead>
                    <TableHead>Status Akun</TableHead>
                    <TableHead>Status Pengaitan</TableHead>
                    <TableHead>Kehadiran</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="py-10 text-center text-text-secondary">Tidak ada data keluarga yang cocok.</TableCell></TableRow>
                  ) : data.map(persit => (
                    <TableRow key={persit.id}>
                      <TableCell><span className="font-medium">{persit.nama}</span></TableCell>
                      <TableCell>{persit.username}</TableCell>
                      <TableCell className="whitespace-nowrap">{persit.requestedNrp || "—"}</TableCell>
                      <TableCell>{persit.personnelName || "Belum terhubung"}</TableCell>
                      <TableCell><Badge variant={persit.status === "AKTIF" ? "success" : "neutral"}>{persit.status}</Badge></TableCell>
                      <TableCell><Badge variant={persit.linkStatus === "DISETUJUI" ? "success" : persit.linkStatus === "MENUNGGU" ? "warning" : "danger"}>{persit.linkStatus}</Badge></TableCell>
                      <TableCell><Badge variant={persit.presence === "DI LUAR" ? "warning" : "success"}>{persit.presence}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:hidden">
            {data.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-text-secondary">Tidak ada data keluarga yang cocok.</div>
            ) : data.map(persit => (
              <div key={persit.id} className="min-w-0 rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-text-primary">{persit.nama}</p>
                    <p className="mt-1 break-all text-xs text-text-secondary">{persit.username}</p>
                  </div>
                  <Badge variant={persit.presence === "DI LUAR" ? "warning" : "success"}>{persit.presence}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                  <div><p className="text-xs text-text-secondary">NRP Personel</p><p className="mt-0.5 break-words">{persit.requestedNrp || "—"}</p></div>
                  <div><p className="text-xs text-text-secondary">Personel terhubung</p><p className="mt-0.5 break-words">{persit.personnelName || "Belum terhubung"}</p></div>
                  <div>
                    <p className="mb-1 text-xs text-text-secondary">Status akun</p>
                    <Badge variant={persit.status === "AKTIF" ? "success" : "neutral"}>{persit.status}</Badge>
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-text-secondary">Status pengaitan</p>
                    <Badge variant={persit.linkStatus === "DISETUJUI" ? "success" : persit.linkStatus === "MENUNGGU" ? "warning" : "danger"}>{persit.linkStatus}</Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} baseUrl="/pengelolaan/keluarga" searchParams={{ search, status }} />}
        </CardContent>
      </Card>
    </div>
  );
}
