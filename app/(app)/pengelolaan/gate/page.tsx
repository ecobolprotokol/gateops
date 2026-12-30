import { getGateListAction } from "@/app/actions/gate";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { QueryParamInput, QueryParamSelect } from "@/components/ui/query-filter";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import Link from "next/link";

interface GatePageProps {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}

export default async function GatePage({ searchParams }: GatePageProps) {
  const params = await searchParams;
  const search = params.search || "";
  const status = params.status === "AKTIF" || params.status === "NONAKTIF" ? params.status : "ALL";
  const pageValue = params.page || "1";
  const parsedPage = /^\d+$/.test(pageValue) ? Number(pageValue) : Number.NaN;
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const result = await getGateListAction({ search, status, page, pageSize: 25 });
  const data = "data" in result ? result.data : [];
  const total = "data" in result ? result.total : 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Manajemen Gate</h1>
          <p className="text-text-secondary mt-1">Kelola gate dan QR Code</p>
        </div>
        <Button asChild>
          <Link href="/pengelolaan/gate/baru">Tambah Gate</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Daftar Gate</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex-1">
              <QueryParamInput name="search" placeholder="Cari nama, lokasi..." value={search} />
            </div>
            <QueryParamSelect name="status" value={status} className="w-[180px]" options={[{ value: "ALL", label: "Semua" }, { value: "AKTIF", label: "AKTIF" }, { value: "NONAKTIF", label: "NONAKTIF" }]} />
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Lokasi</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Regenerasi Terakhir</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-text-secondary">
                      Belum ada gate.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map(gate => (
                    <TableRow key={gate.id}>
                      <TableCell className="font-medium">{gate.name}</TableCell>
                      <TableCell>{gate.location}</TableCell>
                      <TableCell>
                        <Badge variant={gate.status === "AKTIF" ? "success" : "neutral"}>
                          {gate.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-label-sm text-text-secondary">
                        {new Date(gate.qrRegeneratedAt).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/pengelolaan/gate/${gate.id}`}>Detail</Link>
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
              baseUrl="/pengelolaan/gate"
              searchParams={{ search, status }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
