import { getAccountListAction } from "@/app/actions/account";
import { createAccountAction, updateAccountAction, changeAccountStatusAction, resetAccountPasswordAction } from "@/app/actions/account";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { QueryParamInput, QueryParamSelect } from "@/components/ui/query-filter";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import Link from "next/link";

interface AccountPageProps {
  searchParams: Promise<{ search?: string; role?: string; status?: string; page?: string }>;
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const params = await searchParams;
  const search = params.search || "";
  const role = params.role === "SUPER_ADMIN" || params.role === "KOMANDAN" ? params.role : "ALL";
  const status = params.status === "AKTIF" || params.status === "NONAKTIF" ? params.status : "ALL";
  const parsedPage = Number.parseInt(params.page || "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const result = await getAccountListAction({ search, role, status, page, pageSize: 25 });
  const data = "data" in result ? result.data : [];
  const total = "data" in result ? result.total : 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Pengelolaan Akun</h1>
          <p className="text-text-secondary mt-1">Kelola akun Super Admin dan Komandan</p>
        </div>
        <Button asChild>
          <Link href="/pengelolaan/akun/baru">Tambah Akun</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Daftar Akun</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <QueryParamInput name="search" placeholder="Cari nama, username, NRP..." value={search} />
            </div>
            <QueryParamSelect name="role" value={role} className="w-[180px]" options={[{ value: "ALL", label: "Semua Role" }, { value: "SUPER_ADMIN", label: "Super Admin" }, { value: "KOMANDAN", label: "Komandan" }]} />
            <QueryParamSelect name="status" value={status} className="w-[150px]" options={[{ value: "ALL", label: "Semua Status" }, { value: "AKTIF", label: "AKTIF" }, { value: "NONAKTIF", label: "NONAKTIF" }]} />
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>NRP</TableHead>
                  <TableHead>Pangkat</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-text-secondary">
                      Belum ada akun.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map(account => (
                    <TableRow key={account.id}>
                      <TableCell className="font-medium">{account.nama}</TableCell>
                      <TableCell>{account.username}</TableCell>
                      <TableCell>
                        <Badge variant={account.role === "SUPER_ADMIN" ? "accent" : "neutral"}>
                          {account.role.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>{account.nrp || "-"}</TableCell>
                      <TableCell>{account.pangkat || "-"}</TableCell>
                      <TableCell>{account.jabatan || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={account.status === "AKTIF" ? "success" : "neutral"}>
                          {account.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/pengelolaan/akun/${account.id}/edit`}>Ubah</Link>
                        </Button>
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/pengelolaan/akun/${account.id}`}>Detail</Link>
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
              baseUrl="/pengelolaan/akun"
              searchParams={{ search, role, status }}
            />
          )}
        </CardContent></Card>
    </div>
  );
}