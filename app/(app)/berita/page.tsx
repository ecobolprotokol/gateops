"use client";

import { getNewsListAction, getNewsByIdAction, markNewsReadAction, getUnreadNewsCountAction } from "@/app/actions/news";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import * as React from "react";
import { Newspaper, Clock, User, CheckCircle2 } from "lucide-react";
import { formatDateTime } from "@/lib/format";

interface BeritaPageProps {
  searchParams: Promise<{}>;
}

export default function BeritaPage({ searchParams: _searchParams }: BeritaPageProps) {
  const [data, setData] = React.useState<any[]>([]);
  const [category, setCategory] = React.useState<"ALL" | "BERITA" | "PENGUMUMAN">("ALL");
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [total, setTotal] = React.useState(0);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [error, setError] = React.useState("");
  const [openDetail, setOpenDetail] = React.useState(false);
  const [detail, setDetail] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);



  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [listRes, countRes] = await Promise.all([
        getNewsListAction({ page, search, category, pageSize: 12, published: "published" }),
        getUnreadNewsCountAction(),
      ]);
      if ("data" in listRes) {
        setData(listRes.data);
        setTotal(listRes.total);
      } else {
        setError(listRes.error || "Gagal memuat berita.");
      }
      if ("count" in countRes && typeof countRes.count === "number") setUnreadCount(countRes.count);
      else if ("error" in countRes) setError(countRes.error || "Gagal memuat hitungan bacaan.");
    } catch {
      setError("Gagal memuat berita.");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    load();
  }, [page, search, category]);



  const openDetailNews = async (id: string) => {
    const result = await getNewsByIdAction(id);
    if (!result || "error" in result) {
      setError((result as { error?: string })?.error ?? "Gagal memuat berita.");
      return;
    }
    setDetail(result);
    setOpenDetail(true);
    try {
      const marked = await markNewsReadAction(id);
      if ("error" in marked) { setError(String(marked.error)); return; }
      setData(prev => prev.map(d => d.id === id ? { ...d, isRead: true } : d));
      const count = await getUnreadNewsCountAction();
      if ("count" in count && typeof count.count === "number") setUnreadCount(count.count);
    } catch { setError("Gagal memperbarui status bacaan."); }
  };

  const audienceLabel = (a: string) => {
    switch (a) {
      case "SEMUA": return "Semua";
      case "PRAJURIT": return "Prajurit";
      case "ADMIN": return "Admin";
      default: return a;
    }
  };

  if (loading && data.length === 0 && !search) return (
    <div className="mx-auto w-full max-w-[1200px] p-4 py-12 text-center text-text-secondary">Memuat berita...</div>
  );

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-page-title font-semibold tracking-tight flex items-center gap-2">
            <Newspaper className="h-5 w-5" /> Berita &amp; Pengumuman
          </h1>
          <p className="mt-1 text-sm text-text-secondary">Baca berita dan pengumuman terbaru dari komando.</p>
        </div>
        <div className="flex items-center gap-2">
                <Badge variant="neutral">{unreadCount} belum dibaca</Badge>
        </div>
      </div>

      <form onSubmit={e => { e.preventDefault(); setPage(1); setSearch(String(new FormData(e.currentTarget).get("search") || "")); }} className="flex gap-2">
        <input name="search" defaultValue={search} aria-label="Cari berita" placeholder="Cari berita..." className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm" />
        <Button type="submit">Cari</Button>
      </form>
      <div className="flex flex-wrap gap-2" aria-label="Filter kategori">{(["ALL", "BERITA", "PENGUMUMAN"] as const).map(c => <Button key={c} variant={category === c ? "default" : "outline"} aria-pressed={category === c} onClick={() => { setPage(1); setCategory(c); }}>{c === "ALL" ? "Semua" : c === "BERITA" ? "Berita" : "Pengumuman"}</Button>)}</div>
      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive">{error}</div>
      )}

      {total === 0 && !error && (
        <div className="rounded-lg border border-dashed border-border px-8 py-12 text-center">
          <Newspaper className="h-10 w-10 text-text-tertiary mb-3" />
          <h3 className="font-medium text-text-primary">Belum ada berita.</h3>
          <p className="mt-1 text-sm text-text-secondary">Kemungkinan belum ada pengumuman yang diterbitkan untuk Anda.</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.map(item => (
          <Card key={item.id} onClick={() => openDetailNews(item.id)} className="cursor-pointer hover:border-accent transition-colors group">
            {item.hasCover && <img src={`/api/news/${item.id}/media/cover`} alt="" loading="lazy" className="aspect-video w-full rounded-t-lg object-cover" />}
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="line-clamp-1">{item.isPinned ? "📌 " : ""}{item.title}</CardTitle>
                  <p className="text-xs text-text-secondary">{item.category === "PENGUMUMAN" ? "Pengumuman" : "Berita"}</p>
                  {item.excerpt && <CardDescription className="line-clamp-2">{item.excerpt}</CardDescription>}
                </div>
                <Badge variant={item.isRead ? "neutral" : "accent"} className="shrink-0">
                  {item.isRead ? <CheckCircle2 className="mr-1 h-3 w-3" /> : "Belum dibaca"}
                </Badge>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
                <User className="h-3 w-3" /> {item.authorNama || "—"}
                <span className="mx-1">&bull;</span>
                <Clock className="h-3 w-3" /> {formatDateTime(item.createdAt)}
              </div>
              <Badge variant="neutral">{audienceLabel(item.audience)}</Badge>
            </CardHeader>
            <CardFooter>
              <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); openDetailNews(item.id); }}>
                Baca selengkapnya
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)}>Sebelumnya</Button>
        <span className="text-sm">{page} / {Math.max(1, Math.ceil(total / 12))}</span>
        <Button variant="outline" disabled={page * 12 >= total || loading} onClick={() => setPage(p => p + 1)}>Berikutnya</Button>
      </div>
      <Dialog open={openDetail} onOpenChange={setOpenDetail}>
        <DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detail?.title}</DialogTitle>
            <div className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
              <Badge variant="neutral">{detail?.audience ? audienceLabel(detail.audience) : "—"}</Badge>
              {detail?.authorNama && <span>{detail?.authorNama}</span>}
              {detail?.createdAt && <span className="mx-1">&bull;</span>}
              {detail?.createdAt && <span>{formatDateTime(detail?.createdAt)}</span>}
            </div>
          </DialogHeader>
          {detail?.hasCover && <img src={`/api/news/${detail.id}/media/cover`} alt="Foto berita" className="w-full rounded-lg object-contain" />}
          <DialogDescription asChild>
            <div className="prose prose-sm max-w-none text-text-secondary whitespace-pre-wrap break-words">
              {detail?.content}
            </div>
          </DialogDescription>
          {detail?.hasAttachment && <a className="underline text-sm" href={`/api/news/${detail.id}/media/attachment`}>Unduh lampiran PDF</a>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDetail(false)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
