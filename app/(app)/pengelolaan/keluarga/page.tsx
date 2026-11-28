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
  const status = (params.status as "AKTIF" | "NONAKTIF" | "ALL") || "ALL";
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);
  const result = await getPersitAccountListAction({ search, status, page, pageSize: 25 });
  const data = "data" in result ? result.data : [];
  const total = "data" in result ? result.total : 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">Data Keluarga (Persit)</h1>
        <p className="text-text-secondary mt-1">Kelola dan pantau akun keluarga Persit yang terdaftar.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Daftar Keluarga Persit</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center">
            <div className="min-w-0">
              <QueryParamInput name="search" placeholder="Cari nama atau username Persit..." value={search} />
            </div>
            <QueryParamSelect name="status" value={status} className="max-w-full sm:w-full sm:shrink-0" options={[
              { value: "ALL", label: "Semua status" },
              { value: "AKTIF", label: "AKTIF" },
              { value: "NONAKTIF", label: "NONAKTIF" },
            ]} />
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Nama Persit</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>NRP Personel</TableHead>
                <TableHead>Personel Terhubung</TableHead>
                <TableHead>Status Akun</TableHead>
                <TableHead>Status Pengaitan</TableHead>
                <TableHead>Kehadiran Persit</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-text-secondary">Belum ada data keluarga Persit.</TableCell></TableRow>
                ) : data.map(persit => (
                  <TableRow key={persit.id}>
                    <TableCell><p className="font-medium">{persit.nama}</p></TableCell>
                    <TableCell>{persit.username}</TableCell>
                    <TableCell>{persit.requestedNrp}</TableCell>
                    <TableCell>{persit.personnelName || "Belum terhubung"}</TableCell>
                    <TableCell><Badge variant={persit.status === "AKTIF" ? "success" : "neutral"}>{persit.status}</Badge></TableCell>
                    <TableCell><Badge variant={persit.linkStatus === "DISETUJUI" ? "success" : persit.linkStatus === "MENUNGGU" ? "warning" : "danger"}>{persit.linkStatus}</Badge></TableCell>
                    <TableCell><Badge variant={persit.presence === "DI LUAR" ? "warning" : "success"}>{persit.presence}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} baseUrl="/pengelolaan/keluarga" searchParams={{ search, status }} />}
        </CardContent>
      </Card>
    </div>
  );
}
