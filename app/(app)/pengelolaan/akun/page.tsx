import { getAccountListAction } from "@/app/actions/account";
import { createAccountAction, updateAccountAction, changeAccountStatusAction, resetAccountPasswordAction } from "@/app/actions/account";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface AccountPageProps {
  searchParams: Promise<{ search?: string; role?: string; status?: string; page?: string }>;
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const params = await searchParams;
  const search = params.search || "";
  const role = (params.role as "SUPER_ADMIN" | "KOMANDAN" | "ALL") || "ALL";
  const status = (params.status as "AKTIF" | "NONAKTIF" | "ALL") || "ALL";
  const page = parseInt(params.page || "1", 10);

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
          <a href="/pengelolaan/akun/baru">Tambah Akun</a>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Daftar Akun</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Cari nama, username, NRP..."
                value={search}
                onChange={e => {
                  const url = new URL(window.location.href);
                  url.searchParams.set("search", e.target.value);
                  url.searchParams.set("page", "1");
                  window.location.href = url.toString();
                }}
              />
            </div>
            <Select value={role} onValueChange={value => {
              const url = new URL(window.location.href);
              url.searchParams.set("role", value);
              url.searchParams.set("page", "1");
              window.location.href = url.toString();
            }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Role</SelectItem>
                <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                <SelectItem value="KOMANDAN">Komandan</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={value => {
              const url = new URL(window.location.href);
              url.searchParams.set("status", value);
              url.searchParams.set("page", "1");
              window.location.href = url.toString();
            }}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem value="AKTIF">AKTIF</SelectItem>
                <SelectItem value="NONAKTIF">NONAKTIF</SelectItem>
              </SelectContent>
            </Select>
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
                          <a href={`/pengelolaan/akun/${account.id}/edit`}>Ubah</a>
                        </Button>
                        <Button variant="ghost" size="sm" asChild>
                          <a href={`/pengelolaan/akun/${account.id}`}>Detail</a>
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