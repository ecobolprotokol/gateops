import { getRegistrationLinkAction } from "@/app/actions/registration";
import { getPendingRegistrationsAction } from "@/app/actions/personnel";
import { approveRegistrationAction, rejectRegistrationAction } from "@/app/actions/personnel";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface RegistrationPageProps {
  searchParams: Promise<{ tab?: string; page?: string }>;
}

export default async function RegistrationPage({ searchParams }: RegistrationPageProps) {
  const params = await searchParams;
  const tab = params.tab || "link";

  const [linkResult, pendingResult] = await Promise.all([
    getRegistrationLinkAction(),
    getPendingRegistrationsAction(),
  ]);

  const link = (linkResult && "data" in linkResult ? linkResult.data : { isEnabled: false }) as { isEnabled: boolean };
  const pending = ("data" in pendingResult ? pendingResult.data : []) as any[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Pendaftaran Personel</h1>
          <p className="text-text-secondary mt-1">Kelola link pendaftaran dan persetujuan</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border">
        <Button variant={tab === "link" ? "default" : "ghost" } asChild>
          <a href="/pengelolaan/pendaftaran?tab=link">Link Pendaftaran</a>
        </Button>
        <Button variant={tab === "approval" ? "default" : "ghost" } asChild>
          <a href="/pengelolaan/pendaftaran?tab=approval">Menunggu Persetujuan ({pending.length})</a>
        </Button>
      </div>

      {tab === "link" && (
        <Card>
          <CardHeader>
            <CardTitle>Link Pendaftaran Personel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Status: <Badge variant={link.isEnabled ? "success" : "neutral"}>{link.isEnabled ? "AKTIF" : "NONAKTIF"}</Badge></p>
                <p className="text-sm text-text-secondary">Satu link dapat dipakai banyak personel, tanpa batas waktu.</p>
              </div>
              {link.isEnabled ? (
                <Button variant="outline" onClick={async () => { /* disable */ }}>Nonaktifkan</Button>
              ) : (
                <Button onClick={async () => { /* enable */ }}>Nyalakan</Button>
              )}
            </div>
          </CardContent></Card>
      )}

      {tab === "approval" && (
        <Card>
          <CardHeader>
            <CardTitle>Menunggu Persetujuan</CardTitle>
          </CardHeader>
          <CardContent>
            {pending.length === 0 ? (
              <p className="text-text-secondary text-center py-8">Belum ada pendaftaran menunggu persetujuan.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>NRP</TableHead>
                      <TableHead>Nama</TableHead>
                      <TableHead>Pangkat</TableHead>
                      <TableHead>Jabatan</TableHead>
                      <TableHead>Username</TableHead>
                      <TableHead>Waktu Daftar</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pending.map(p => (
                      <TableRow key={p.id}>
                        <TableCell>{p.nrp}</TableCell>
                        <TableCell className="font-medium">{p.nama}</TableCell>
                        <TableCell>{p.pangkat}</TableCell>
                        <TableCell>{p.jabatan}</TableCell>
                        <TableCell>{p.username}</TableCell>
                        <TableCell className="text-label-sm text-text-secondary">{formatDateTime(p.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" onClick={async () => { /* approve */ }}>Setujui</Button>
                          <Button size="sm" variant="outline" onClick={async () => { /* reject */ }}>Tolak</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent></Card>
      )}
    </div>
  );
}