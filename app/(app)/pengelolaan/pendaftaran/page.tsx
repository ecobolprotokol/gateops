import { getRegistrationLinkAction } from "@/app/actions/registration";
import { getPendingRegistrationsAction } from "@/app/actions/personnel";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { RegistrationLinkControls, RegistrationApprovalActions } from "@/components/registration/registration-controls";
import { formatDateTime } from "@/lib/format";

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

  // Both server actions return their domain values directly (not a { data } envelope).
  const linkError = linkResult && "error" in linkResult ? linkResult.error : null;
  const link = linkResult && "isEnabled" in linkResult ? linkResult : { isEnabled: false };
  const pending = Array.isArray(pendingResult) ? pendingResult : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Pendaftaran Personel</h1>
          <p className="text-text-secondary mt-1">Kelola link pendaftaran dan persetujuan</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border">
        <Button variant={tab === "link" ? "default" : "ghost"} asChild>
          <a href="/pengelolaan/pendaftaran?tab=link">Link Pendaftaran</a>
        </Button>
        <Button variant={tab === "approval" ? "default" : "ghost"} asChild>
          <a href="/pengelolaan/pendaftaran?tab=approval">Menunggu Persetujuan ({pending.length})</a>
        </Button>
      </div>

      {tab === "link" && (
        <Card>
          <CardHeader>
            <CardTitle>Link Pendaftaran Personel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {linkError ? (
              <p className="text-sm text-danger" role="alert">Status link tidak dapat dibaca: {linkError}</p>
            ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-medium">Status: <Badge variant={link.isEnabled ? "success" : "neutral"}>{link.isEnabled ? "AKTIF" : "NONAKTIF"}</Badge></p>
                <p className="text-sm text-text-secondary">Satu link dapat dipakai banyak personel, tanpa batas waktu.</p>
              </div>
              <RegistrationLinkControls isEnabled={link.isEnabled} />
            </div>
            )}
          </CardContent>
        </Card>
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
                    {pending.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{p.nrp}</TableCell>
                        <TableCell className="font-medium">{p.nama}</TableCell>
                        <TableCell>{p.pangkat}</TableCell>
                        <TableCell>{p.jabatan}</TableCell>
                        <TableCell>{p.username}</TableCell>
                        <TableCell className="text-label-sm text-text-secondary">{formatDateTime(p.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <RegistrationApprovalActions personnelId={p.id} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
