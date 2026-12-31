"use client";

import { getPersonnelListAction } from "@/app/actions/personnel";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { QueryParamInput, QueryParamSelect } from "@/components/ui/query-filter";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as React from "react";

interface PersonnelPageProps {
  searchParams?: Promise<{ search?: string; status?: string; page?: string }>;
}

export default function PersonnelPage({ searchParams: _searchParams }: PersonnelPageProps) {
  const params = useSearchParams();
  const search = params.get("search") || "";
  const statusRaw = params.get("status");
  const status = (statusRaw === "AKTIF" || statusRaw === "NONAKTIF" || statusRaw === "MENUNGGU" ? statusRaw : "ALL") as "AKTIF" | "NONAKTIF" | "MENUNGGU" | "ALL";
  const pageValue = params.get("page") || "1";
  const page = Math.max(1, parseInt(pageValue, 10) || 1);

  const [data, setData] = React.useState<any[]>([]);
  const [total, setTotal] = React.useState(0);
  const [error, setError] = React.useState("");
  const [deleteLoading, setDeleteLoading] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<{ id: string; nama: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);

  const totalPages = Math.ceil(total / 25);

  React.useEffect(() => {
    let active = true;
    getPersonnelListAction({ search, status, page, pageSize: 25 })
      .then(result => {
        if (!active) return;
        if ("data" in result) {
          setData(result.data);
          setTotal(result.total);
        } else {
          setError(result.error || "Gagal memuat data personel.");
        }
      })
      .catch(() => {
        if (!active) return;
        setError("Gagal memuat data personel.");
      });
    return () => { active = false; };
  }, [search, status, page]);

  const handleDelete = async (_formData: FormData) => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/accounts/${deleteTarget.id}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok) {
        setError(String((result as { error?: { message?: string } })?.error?.message ?? "Gagal menghapus personel."));
      } else {
        setData(data.filter(p => p.id !== deleteTarget.id));
        setTotal(prev => Math.max(0, prev - 1));
        setShowDeleteConfirm(false);
        setDeleteTarget(null);
      }
    } catch {
      setError("Gagal menghapus personel.");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-page-title font-semibold tracking-tight">Data Personel</h1>
          <p className="mt-1 text-sm text-text-secondary">Kelola data, status akun, dan kehadiran personel.</p>
        </div>
        <Button asChild className="w-full shrink-0 sm:w-auto">
          <Link href="/personel/baru">Tambah Personel</Link>
        </Button>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive">{error}</div>
      )}

      <Card>
        <CardHeader className="gap-1 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Daftar Personel</CardTitle>
            <span className="text-xs text-text-secondary">{total.toLocaleString("id-ID")} data</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <QueryParamInput name="search" placeholder="Cari nama, NRP, atau username..." value={search} />
            <QueryParamSelect name="status" value={status} options={[
              { value: "ALL", label: "Semua status" },
              { value: "AKTIF", label: "Aktif" },
              { value: "NONAKTIF", label: "Nonaktif" },
              { value: "MENUNGGU", label: "Menunggu persetujuan" },
            ]} />
          </div>

          <div className="hidden md:block">
            <div className="overflow-x-auto rounded-lg border border-border">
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
                    <TableRow><TableCell colSpan={8} className="py-10 text-center text-text-secondary">Tidak ada data personel yang cocok.</TableCell></TableRow>
                  ) : data.map(personnel => (
                    <TableRow key={personnel.id}>
                      <TableCell><span className="font-medium">{personnel.nama}</span></TableCell>
                      <TableCell className="whitespace-nowrap">{personnel.nrp || "—"}</TableCell>
                      <TableCell>{personnel.pangkat || "—"}</TableCell>
                      <TableCell>{personnel.jabatan || "—"}</TableCell>
                      <TableCell>{personnel.username}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant={personnel.status === "AKTIF" ? "success" : "neutral"}>{personnel.status}</Badge>
                          {personnel.approvalStatus === "MENUNGGU" && <Badge variant="warning">MENUNGGU</Badge>}
                        </div>
                      </TableCell>
                      <TableCell><Badge variant={personnel.presence === "DI LUAR" ? "warning" : "success"}>{personnel.presence}</Badge></TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" asChild><Link href={`/personel/${personnel.id}/edit`}>Ubah</Link></Button>
                          <Button variant="ghost" size="sm" asChild><Link href={`/personel/${personnel.id}`}>Detail</Link></Button>
                          <Button variant="destructive" size="sm" onClick={() => { setDeleteTarget({ id: personnel.id, nama: personnel.nama }); setShowDeleteConfirm(true); }}>Hapus</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:hidden">
            {data.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-text-secondary">Tidak ada data personel yang cocok.</div>
            ) : data.map(personnel => (
              <div key={personnel.id} className="min-w-0 rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-text-primary">{personnel.nama}</p>
                    <p className="mt-1 text-xs text-text-secondary">{personnel.nrp || "NRP belum tersedia"} · {personnel.username}</p>
                  </div>
                  <Badge variant={personnel.presence === "DI LUAR" ? "warning" : "success"}>{personnel.presence}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                  <div><p className="text-xs text-text-secondary">Pangkat</p><p className="mt-0.5 break-words">{personnel.pangkat || "—"}</p></div>
                  <div><p className="text-xs text-text-secondary">Jabatan</p><p className="mt-0.5 break-words">{personnel.jabatan || "—"}</p></div>
                  <div className="col-span-2">
                    <p className="mb-1 text-xs text-text-secondary">Status akun</p>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={personnel.status === "AKTIF" ? "success" : "neutral"}>{personnel.status}</Badge>
                      {personnel.approvalStatus === "MENUNGGU" && <Badge variant="warning">MENUNGGU</Badge>}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex gap-2 border-t border-border pt-3">
                  <Button variant="outline" size="sm" className="flex-1" asChild><Link href={`/personel/${personnel.id}`}>Detail</Link></Button>
                  <Button size="sm" className="flex-1" asChild><Link href={`/personel/${personnel.id}/edit`}>Ubah</Link></Button>
                  <Button variant="destructive" size="sm" className="flex-1" onClick={() => { setDeleteTarget({ id: personnel.id, nama: personnel.nama }); setShowDeleteConfirm(true); }}>Hapus</Button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} baseUrl="/personel" searchParams={{ search, status }} />}

          <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Hapus Personel</DialogTitle>
                <DialogDescription>
                  Seluruh data {deleteTarget?.nama ?? "personel ini"} akan dihapus permanen, termasuk riwayat aktivitas dan lokasi GPS. Tindakan ini tidak dapat dibatalkan.
                  {deleteTarget && data.find(p => p.id === deleteTarget.id)?.presence === "DI LUAR" && (
                    <span className="block mt-2 font-medium text-warning">Personel sedang DI LUAR.</span>
                  )}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Batal</Button>
                <form action={handleDelete}>
                  <Button variant="destructive" disabled={deleteLoading}>
                    {deleteLoading ? "Menghapus..." : "Hapus Permanen"}
                  </Button>
                </form>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
