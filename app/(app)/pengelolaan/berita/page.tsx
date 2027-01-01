"use client";

import { createNewsAction, updateNewsAction, deleteNewsAction, publishNewsAction, getNewsListAction } from "@/app/actions/news";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { Plus, Newspaper } from "lucide-react";
import { formatDateTime } from "@/lib/format";

interface BeritaPengelolaanPageProps {
  searchParams?: Promise<{ search?: string; audience?: string; page?: string }>;
}

export default function BeritaPengelolaanPage({ searchParams: _searchParams }: BeritaPengelolaanPageProps) {
  const params = useSearchParams();
  const search = params.get("search") || "";
  const audience = (params.get("audience") === "SEMUA" || params.get("audience") === "PRAJURIT" || params.get("audience") === "ADMIN" ? params.get("audience") : "ALL") as "SEMUA" | "PRAJURIT" | "ADMIN" | "ALL";
  const pageValue = params.get("page") || "1";
  const page = Math.max(1, parseInt(pageValue, 10) || 1);

  const [data, setData] = React.useState<any[]>([]);
  const [total, setTotal] = React.useState(0);
  const [error, setError] = React.useState("");
  const [openCreate, setOpenCreate] = React.useState(false);
  const [openEdit, setOpenEdit] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<{ id: string; title: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<{ id: string; title: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = React.useState(false);
  const [publishLoading, setPublishLoading] = React.useState<Record<string, boolean>>({});
  const [createForm, setCreateForm] = React.useState<{ title: string; excerpt: string; content: string; audience: "SEMUA" | "PRAJURIT" | "ADMIN"; expiresAt: string; category: "BERITA" | "PENGUMUMAN"; isPinned: boolean }>({ title: "", excerpt: "", content: "", audience: "SEMUA", category: "BERITA", isPinned: false, expiresAt: "" });
  const [editForm, setEditForm] = React.useState<{ title: string; excerpt: string; content: string; audience: "SEMUA" | "PRAJURIT" | "ADMIN"; expiresAt: string; category: "BERITA" | "PENGUMUMAN"; isPinned: boolean }>({ title: "", excerpt: "", content: "", audience: "SEMUA", category: "BERITA", isPinned: false, expiresAt: "" });
  const [createErrors, setCreateErrors] = React.useState<Record<string, string>>({});
  const [editErrors, setEditErrors] = React.useState<Record<string, string>>({});

  const totalPages = Math.ceil(total / 25);

  const load = React.useCallback(async () => {
    const result = await getNewsListAction({ search, audience, page, pageSize: 25, published: "all" });
    if ("data" in result) {
      setData(result.data);
      setTotal(result.total);
    } else {
      setError(result.error || "Gagal memuat data berita.");
    }
  }, [search, audience, page]);

  React.useEffect(() => { load(); }, [load]);

  const audienceLabel = (a: string) => {
    switch (a) {
      case "SEMUA": return "Semua";
      case "PRAJURIT": return "Prajurit";
      case "ADMIN": return "Admin";
      default: return a;
    }
  };

  const validate = (values: { title: string; content: string }) => {
    const e: Record<string, string> = {};
    if (values.title.trim().length < 3) e.title = "Judul minimal 3 karakter";
    else if (values.title.length > 200) e.title = "Judul maksimal 200 karakter";
    if (!values.content.trim()) e.content = "Konten wajib diisi";
    else if (values.content.length > 5000) e.content = "Konten maksimal 5000 karakter";
    return e;
  };

  const handleCreate = async (publish = true) => {
    const errors = validate(createForm);
    setCreateErrors(errors);
    if (Object.keys(errors).length > 0) return;
    const formData = new FormData();
    formData.append("isPublished", String(publish));
    formData.append("category", createForm.category);
    formData.append("isPinned", String(createForm.isPinned));
    formData.append("title", createForm.title);
    formData.append("excerpt", createForm.excerpt);
    formData.append("content", createForm.content);
    formData.append("audience", createForm.audience);
    formData.append("expiresAt", createForm.expiresAt ? new Date(createForm.expiresAt).toISOString() : "");
    const result = await createNewsAction(formData);
    if ("error" in result) {
      setError(result.error as string);
      return;
    }
    setCreateForm({ title: "", excerpt: "", content: "", audience: "SEMUA", category: "BERITA", isPinned: false, expiresAt: "" });
    setOpenCreate(false);
    setError("");
    await load();
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    const errors = validate(editForm);
    setEditErrors(errors);
    if (Object.keys(errors).length > 0) return;
    const formData = new FormData();
    formData.append("category", editForm.category);
    formData.append("isPinned", String(editForm.isPinned));
    formData.append("title", editForm.title);
    formData.append("excerpt", editForm.excerpt);
    formData.append("content", editForm.content);
    formData.append("audience", editForm.audience);
    formData.append("expiresAt", editForm.expiresAt ? new Date(editForm.expiresAt).toISOString() : "");
    const result = await updateNewsAction(editTarget.id, formData);
    if ("error" in result) {
      setError(result.error as string);
      return;
    }
    setOpenEdit(false);
    setEditTarget(null);
    setError("");
    await load();
  };

  const [mediaBusy,setMediaBusy] = React.useState(false);
  const [mediaMessage,setMediaMessage] = React.useState("");
  const changeMedia = async (kind:string,file?:File) => {
    if(!editTarget) return;
    setMediaBusy(true);setMediaMessage("");
    try {
      if(file && file.size>2097152) throw new Error("Ukuran maksimal 2 MB.");
      const res=await fetch(`/api/news/${editTarget.id}/media/${kind}`,file ? {method:"PUT",headers:{"Content-Type":file.type},body:file} : {method:"DELETE"});
      if(!res.ok) throw new Error("Gagal menyimpan media. Periksa format dan ukuran.");
      setMediaMessage(file ? "Media tersimpan." : "Media dihapus.");
      await load();
    } catch(e){setMediaMessage(e instanceof Error ? e.message : "Gagal mengubah media.");}
    finally{setMediaBusy(false);}
  };
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const result = await deleteNewsAction(deleteTarget.id);
      if ("error" in result) {
        setError(result.error as string);
      } else {
        setData(data.filter(d => d.id !== deleteTarget.id));
        setTotal(prev => Math.max(0, prev - 1));
        setShowDeleteConfirm(false);
        setDeleteTarget(null);
      }
    } catch {
      setError("Gagal menghapus berita.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const togglePublish = async (id: string, isPublished: boolean) => {
    setPublishLoading(prev => ({ ...prev, [id]: true }));
    try {
      const result = await publishNewsAction(id, !isPublished);
      if ("error" in result) {
        setError(result.error as string);
      } else {
        await load();
      }
    } catch {
      setError("Gagal mengubah status publikasi.");
    } finally {
      setPublishLoading(prev => { const n = { ...prev }; delete n[id]; return n; });
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-page-title font-semibold tracking-tight flex items-center gap-2">
            <Newspaper className="h-5 w-5" /> Berita &amp; Pengumuman
          </h1>
          <p className="mt-1 text-sm text-text-secondary">Publikasikan berita dan pengumuman untuk prajurit serta admin.</p>
        </div>
        <Button onClick={() => setOpenCreate(true)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Terbitkan Berita
        </Button>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive">{error}</div>
      )}

      <Card>
        <CardHeader className="gap-1 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Daftar Berita</CardTitle>
            <span className="text-xs text-text-secondary">{total.toLocaleString("id-ID")} berita</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <div className="flex flex-col gap-1">
              <label className="text-label-sm text-text-secondary">Cari</label>
              <input
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:border-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
                value={search}
                onChange={e => {
                  const sp = new URLSearchParams(params.toString() as string);
                  sp.set("search", e.target.value);
                  sp.set("page", "1");
                  void (window as any).history.pushState(null, "", `?${sp.toString()}`);
                }}
              />
            </div>
            <select
              className="flex h-9 w-full shrink-0 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:border-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
              value={audience}
              onChange={e => {
                const sp = new URLSearchParams(params.toString() as string);
                sp.set("audience", e.target.value);
                sp.set("page", "1");
                void (window as any).history.pushState(null, "", `?${sp.toString()}`);
              }}
            >
              <option value="ALL">Semua audiens</option>
              <option value="SEMUA">Semua</option>
              <option value="PRAJURIT">Prajurit</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>

          <div className="hidden md:block">
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Judul</TableHead>
                    <TableHead>Audiens</TableHead>
                    <TableHead>Penulis</TableHead>
                    <TableHead>Dibuat</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="py-10 text-center text-text-secondary">Tidak ada berita yang cocok.</TableCell></TableRow>
                  ) : data.map(item => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-text-primary">{item.isPinned ? "📌 " : ""}{item.title}</span>
                          {typeof item.readerCount === "number" && <p className="text-xs text-text-secondary">{item.readerCount} pembaca · {item.category === "PENGUMUMAN" ? "Pengumuman" : "Berita"}</p>}
                          {item.excerpt && <p className="mt-0.5 text-xs text-text-secondary line-clamp-2">{item.excerpt}</p>}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap"><Badge variant="neutral">{audienceLabel(item.audience)}</Badge></TableCell>
                      <TableCell className="whitespace-nowrap text-sm">{item.authorNama || "—"}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-text-secondary">{formatDateTime(item.createdAt)}</TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant={item.isPublished ? "default" : "outline"}
                          size="sm"
                          disabled={publishLoading[item.id]}
                          onClick={() => togglePublish(item.id, item.isPublished)}
                        >
                          {publishLoading[item.id] ? "..." : item.expiresAt && new Date(item.expiresAt) < new Date() ? "Kedaluwarsa" : item.isPublished ? "Terbit" : "Draft"}
                        </Button>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => {
                            setEditForm({ title: item.title, excerpt: item.excerpt ?? "", content: item.content, audience: item.audience, category: item.category ?? "BERITA", isPinned: !!item.isPinned, expiresAt: item.expiresAt ? new Date(new Date(item.expiresAt).getTime() - new Date(item.expiresAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "" });
                            setEditTarget({ id: item.id, title: item.title });
                            setOpenEdit(true);
                          }}>Ubah</Button>
                          <Button variant="destructive" size="sm" onClick={() => { setDeleteTarget({ id: item.id, title: item.title }); setShowDeleteConfirm(true); }}>Hapus</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="grid gap-3 md:hidden">
            {data.length === 0 && <p className="py-8 text-center text-text-secondary">Tidak ada berita yang cocok.</p>}
            {data.map(item => <Card key={item.id}><CardContent className="space-y-3 p-4">
              <p className="font-semibold break-words">{item.isPinned ? "📌 " : ""}{item.title}</p>
              {typeof item.readerCount === "number" && <p className="text-xs text-text-secondary">{item.readerCount} pembaca · {item.category === "PENGUMUMAN" ? "Pengumuman" : "Berita"}</p>}
              <p className="text-sm text-text-secondary break-words">{item.excerpt}</p>
              <div className="flex flex-wrap gap-2"><Badge variant="neutral">{audienceLabel(item.audience)}</Badge><Badge variant="neutral">{item.expiresAt && new Date(item.expiresAt) < new Date() ? "Kedaluwarsa" : item.isPublished ? "Terbit" : "Draft"}</Badge></div>
              <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={publishLoading[item.id]} onClick={() => togglePublish(item.id, item.isPublished)}>{item.isPublished ? "Tarik" : "Terbitkan"}</Button><Button size="sm" variant="outline" onClick={() => { setEditForm({ title: item.title, excerpt: item.excerpt ?? "", content: item.content, audience: item.audience, category: item.category ?? "BERITA", isPinned: !!item.isPinned, expiresAt: item.expiresAt ? new Date(new Date(item.expiresAt).getTime() - new Date(item.expiresAt).getTimezoneOffset() * 60000).toISOString().slice(0,16) : "" }); setEditTarget({ id: item.id, title: item.title }); setOpenEdit(true); }}>Ubah</Button><Button size="sm" variant="destructive" onClick={() => { setDeleteTarget({ id: item.id, title: item.title }); setShowDeleteConfirm(true); }}>Hapus</Button></div>
            </CardContent></Card>)}
          </div>
          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} baseUrl="/pengelolaan/berita" searchParams={{ search, ...(audience !== "ALL" ? { audience } : {}) }} />}

          <Dialog open={openCreate} onOpenChange={setOpenCreate}>
            <DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Terbitkan Berita Baru</DialogTitle>
                <DialogDescription>Tulis berita atau pengumuman yang akan diterima prajurit dan admin.</DialogDescription>
              </DialogHeader>
              <form onSubmit={e => { e.preventDefault(); handleCreate(); }} className="space-y-4">
                {createErrors.title && <p className="text-sm text-destructive">{createErrors.title}</p>}
                <div className="space-y-1.5">
                  <Label>Kategori<select className="block w-full rounded border bg-background p-2" value={createForm.category} onChange={e => setCreateForm(prev => ({...prev, category: e.target.value as "BERITA" | "PENGUMUMAN"}))}><option value="BERITA">Berita</option><option value="PENGUMUMAN">Pengumuman</option></select></Label>
                  <label className="flex gap-2 items-center"><input type="checkbox" checked={createForm.isPinned} onChange={e => setCreateForm(prev => ({...prev, isPinned: e.target.checked}))} /> Sematkan di atas</label>
                  <Label htmlFor="news-title">Judul</Label>
                  <Input id="news-title" value={createForm.title} onChange={e => setCreateForm(prev => ({ ...prev, title: e.target.value }))} placeholder="Judul berita" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="news-excerpt">Ringkasan (opsional)</Label>
                  <Input id="news-excerpt" value={createForm.excerpt} onChange={e => setCreateForm(prev => ({ ...prev, excerpt: e.target.value }))} placeholder="Ringkasan singkat" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="news-content">Konten</Label>
                  <textarea id="news-content" className="w-full h-48 font-mono text-sm border border-input rounded-md bg-background px-3 py-2 focus:border-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50" value={createForm.content} onChange={e => setCreateForm(prev => ({ ...prev, content: e.target.value }))} />
                </div>
                {createErrors.content && <p className="text-sm text-destructive">{createErrors.content}</p>}
                <div className="space-y-1.5">
                  <Label htmlFor="news-audience">Audiens</Label>
                  <select id="news-audience" className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:border-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent" value={createForm.audience} onChange={e => setCreateForm(prev => ({ ...prev, audience: e.target.value as "SEMUA" | "PRAJURIT" | "ADMIN" }))}>
                    <option value="SEMUA">Semua</option>
                    <option value="PRAJURIT">Prajurit</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="news-expires">Kadaluarsa (opsional)</Label>
                  <input id="news-expires" type="datetime-local" className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:border-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent" value={createForm.expiresAt} onChange={e => setCreateForm(prev => ({ ...prev, expiresAt: e.target.value }))} />
                </div>
                <DialogFooter>
                  <Button variant="outline" type="button" onClick={() => setOpenCreate(false)}>Batal</Button>
                  <Button type="button" variant="outline" onClick={() => handleCreate(false)}>Simpan draft</Button>
                  <Button type="submit">Terbitkan</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={openEdit} onOpenChange={v => {if(!mediaBusy){setOpenEdit(v);setMediaMessage("");}}}>
            <DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Ubah Berita</DialogTitle>
                <DialogDescription>Mengubah {editTarget?.title ?? "berita ini"}.</DialogDescription>
              </DialogHeader>
              <div className="space-y-2 rounded border p-3">
                <p className="text-sm font-medium">Media berita (maksimal 2 MB per file)</p>
                {(["cover","attachment"] as const).map(kind => <div key={kind} className="space-y-1">
                  <label className="block text-sm">{kind==="cover"?"Foto sampul":"Lampiran PDF"}<input type="file" disabled={mediaBusy} accept={kind==="cover"?"image/jpeg,image/png,image/webp":"application/pdf"} className="block w-full text-sm" onChange={e=>{const f=e.target.files?.[0];if(f) void changeMedia(kind,f);e.target.value="";}} /></label>
                  <Button type="button" size="sm" variant="outline" disabled={mediaBusy} onClick={()=>changeMedia(kind)}>Hapus media</Button>
                </div>)}
                <p role="status" className="text-sm">{mediaBusy?"Memproses...":mediaMessage}</p>
              </div>
              <form onSubmit={e => { e.preventDefault(); handleEditSave(); }} className="space-y-4">
                {editErrors.title && <p className="text-sm text-destructive">{editErrors.title}</p>}
                <div className="space-y-1.5">
                  <Label>Kategori<select className="block w-full rounded border bg-background p-2" value={editForm.category} onChange={e => setEditForm(prev => ({...prev, category: e.target.value as "BERITA" | "PENGUMUMAN"}))}><option value="BERITA">Berita</option><option value="PENGUMUMAN">Pengumuman</option></select></Label>
                  <label className="flex gap-2 items-center"><input type="checkbox" checked={editForm.isPinned} onChange={e => setEditForm(prev => ({...prev, isPinned: e.target.checked}))} /> Sematkan di atas</label>
                  <Label htmlFor="edit-news-title">Judul</Label>
                  <Input id="edit-news-title" value={editForm.title} onChange={e => setEditForm(prev => ({ ...prev, title: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-news-excerpt">Ringkasan (opsional)</Label>
                  <Input id="edit-news-excerpt" value={editForm.excerpt} onChange={e => setEditForm(prev => ({ ...prev, excerpt: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-news-content">Konten</Label>
                  <textarea id="edit-news-content" className="w-full h-48 font-mono text-sm border border-input rounded-md bg-background px-3 py-2 focus:border-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent" value={editForm.content} onChange={e => setEditForm(prev => ({ ...prev, content: e.target.value }))} />
                </div>
                {editErrors.content && <p className="text-sm text-destructive">{editErrors.content}</p>}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-news-audience">Audiens</Label>
                  <select id="edit-news-audience" className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:border-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent" value={editForm.audience} onChange={e => setEditForm(prev => ({ ...prev, audience: e.target.value as "SEMUA" | "PRAJURIT" | "ADMIN" }))}>
                    <option value="SEMUA">Semua</option>
                    <option value="PRAJURIT">Prajurit</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div className="space-y-1.5"><Label htmlFor="edit-news-expires">Kedaluwarsa (opsional)</Label><Input id="edit-news-expires" type="datetime-local" value={editForm.expiresAt} onChange={e => setEditForm(prev => ({ ...prev, expiresAt: e.target.value }))} /></div>
                <DialogFooter>
                  <Button variant="outline" type="button" onClick={() => setOpenEdit(false)}>Batal</Button>
                  <Button type="submit">Simpan</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Hapus Berita</DialogTitle>
                <DialogDescription>
                  Berita "{deleteTarget?.title ?? ""}" akan dihapus permanen untuk semua audiens. Tindakan ini tidak dapat dibatalkan.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setShowDeleteConfirm(false)}>Batal</Button>
                <form onSubmit={e => { e.preventDefault(); handleDelete(); }}>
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
