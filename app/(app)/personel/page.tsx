import { getPersonnelListAction } from "@/app/actions/personnel";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { formatDateTime } from "@/lib/format";
import Link from "next/link";

interface PersonnelPageProps {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}

export default async function PersonnelPage({ searchParams }: PersonnelPageProps) {
  const params = await searchParams;
  const search = params.search || "";
  const status = (params.status as "AKTIF" | "NONAKTIF" | "MENUNGGU" | "ALL") || "ALL";
  const page = parseInt(params.page || "1", 10);

  const result = await getPersonnelListAction({ search, status, page, pageSize: 25 });
  const data = "data" in result ? result.data : [];
  const total = "data" in result ? result.total : 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Data Personel</h1>
          <p className="text-text-secondary mt-1">Kelola data personel</p>
        </div>
        <Button asChild>
          <Link href="/personel/baru">Tambah Personel</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Daftar Personel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Cari nama, NRP, username..."
                value={search}
                onChange={e => {
                  const url = new URL(window.location.href);
                  url.searchParams.set("search", e.target.value);
                  url.searchParams.set("page", "1");
                  window.location.href = url.toString();
                }}
              />
            </div>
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
                <SelectItem value="ALL">Semua</SelectItem>
                <SelectItem value="AKTIF">AKTIF</SelectItem>
                <SelectItem value="NONAKTIF">NONAKTIF</SelectItem>
                <SelectItem value="MENUNGGU">Menunggu Persetujuan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>NRP</TableHead>
                  <TableHead>Pangkat</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Kehadiran</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-text-secondary">
                      Belum ada personel.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map(personnel => (
                    <TableRow key={personnel.id}>
                      <TableCell>
                        <p className="font-medium">{personnel.nama}</p>
                      </TableCell>
                      <TableCell>{personnel.nrp}</TableCell>
                      <TableCell>{personnel.pangkat}</TableCell>
                      <TableCell>{personnel.jabatan}</TableCell>
                      <TableCell>{personnel.username}</TableCell>
                      <TableCell>
                        <Badge variant={personnel.status === "AKTIF" ? "success" : "neutral"}>
                          {personnel.status}
                        </Badge>
                        {personnel.approvalStatus === "MENUNGGU" && (
                          <Badge variant="warning" className="ml-2">MENUNGGU</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={personnel.presence === "DI LUAR" ? "warning" : "success"}>
                          {personnel.presence}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/personel/${personnel.id}/edit`}>Ubah</Link>
                        </Button>
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/personel/${personnel.id}`}>Detail</Link>
                        </Button>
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
              baseUrl="/personel"
              searchParams={{ search, status }}
            />
          )}
        </CardContent></Card>
    </div>
  );
}