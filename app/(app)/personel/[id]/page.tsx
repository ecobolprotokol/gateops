"use client";

import Link from "next/link";
import { notFound, useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import * as React from "react";

export default function PersonnelDetailPage({ params: _params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = useParams();
  const personnelId = typeof id === "string" ? id : Array.isArray(id) ? id[0] : "";
  const [personnel, setPersonnel] = React.useState<any>(null);
  const [presence, setPresence] = React.useState<"DI DALAM" | "DI LUAR">("DI DALAM");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [deleteLoading, setDeleteLoading] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    if (!personnelId) {
      notFound();
      return;
    }
    fetch(`/api/accounts/${personnelId}`)
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          if (res.status === 404) { notFound(); return; }
          setError("Gagal memuat data personel.");
          setLoading(false);
          return;
        }
        const data = await res.json();
        setPersonnel(data.account);
        if (data.presence) setPresence(data.presence);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Gagal memuat data personel.");
        setLoading(false);
      });
    return () => { active = false; };
  }, [personnelId]);

  const handleDelete = async (_formData: FormData) => {
    if (!personnel) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/accounts/${personnel.id}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok) {
        setError(String((result as { error?: { message?: string } })?.error?.message ?? ""));
        setShowDeleteConfirm(false);
      } else {
        router.push("/personel");
        router.refresh();
      }
    } catch {
      setError("Gagal menghapus personel.");
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading) return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p className="text-sm text-text-secondary">Memuat...</p>
    </div>
  );

  if (!personnel) return notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {error && <div className="rounded-md bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive">{error}</div>}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Detail Personel</h1>
          <p className="mt-1 text-text-secondary">Informasi akun dan identitas personel.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link href={`/personel/${personnel.id}/edit`}>Edit Personel</Link></Button>
          <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>Hapus Personel</Button>
        </div>
      </div>
      <Card>
        <CardHeader><CardTitle>{personnel.nama}</CardTitle></CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div><p className="text-label-sm text-text-secondary">NRP</p><p className="font-medium">{personnel.nrp ?? "—"}</p></div>
          <div><p className="text-label-sm text-text-secondary">Username</p><p className="font-medium">{personnel.username}</p></div>
          <div><p className="text-label-sm text-text-secondary">Pangkat</p><p className="font-medium">{personnel.pangkat ?? "—"}</p></div>
          <div><p className="text-label-sm text-text-secondary">Jabatan</p><p className="font-medium">{personnel.jabatan ?? "—"}</p></div>
          <div><p className="text-label-sm text-text-secondary">Status Akun</p><p className="font-medium">{personnel.status}</p></div>
          <div><p className="text-label-sm text-text-secondary">Persetujuan</p><p className="font-medium">{personnel.approvalStatus}</p></div>
        </CardContent>
      </Card>

      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Personel</DialogTitle>
            <DialogDescription>
              Seluruh data {personnel.nama} akan dihapus permanen, termasuk riwayat aktivitas dan lokasi GPS. Tindakan ini tidak dapat dibatalkan.
              {presence === "DI LUAR" && (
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
    </div>
  );
}
