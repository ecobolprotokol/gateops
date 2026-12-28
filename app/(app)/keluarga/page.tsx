import { getPersitDashboardAction } from "@/app/actions/persit";
import { getSession } from "@/server/auth/session";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function KeluargaPage() {
  const session = await getSession();
  if (!session) return null;

  const result = await getPersitDashboardAction();
  const dashboard = (result && typeof result === "object" && "error" in result
    ? null
    : result && typeof result === "object" && "data" in result
      ? result.data
      : result) as { link: any; personnel?: any; presence: string } | null;

  if (!dashboard) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="py-12 text-center">
            <p role="alert" className="text-text-secondary">Tidak dapat memuat data keluarga. Periksa koneksi, lalu muat ulang halaman.</p>
          </CardContent></Card>
      </div>
    );
  }

  const { link, personnel, presence } = dashboard;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">Dashboard Keluarga</h1>
        <p className="text-text-secondary mt-1">Pantau status personel yang terhubung</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Status Pengaitan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Badge variant={
              link.status === "MENUNGGU" ? "warning" :
              link.status === "DISETUJUI" ? "success" : "danger"
            }>
              {link.status}
            </Badge>
            {link.status === "MENUNGGU" && (
              <p className="text-text-secondary">Pengajuan pengaitan menunggu verifikasi Super Admin.</p>
            )}
            {link.status === "DITOLAK" && (
              <p className="text-text-secondary">Pengajuan pengaitan ditolak. Hubungi Super Admin.</p>
            )}
          </div>
        </CardContent></Card>

      {personnel && (
        <Card>
          <CardHeader>
            <CardTitle>Data Personel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-label-sm text-text-secondary">NRP</p>
                <p className="font-medium">{personnel.nrp}</p>
              </div>
              <div>
                <p className="text-label-sm text-text-secondary">Nama</p>
                <p className="font-medium">{personnel.nama}</p>
              </div>
              <div>
                <p className="text-label-sm text-text-secondary">Pangkat</p>
                <p>{personnel.pangkat}</p>
              </div>
              <div>
                <p className="text-label-sm text-text-secondary">Jabatan</p>
                <p>{personnel.jabatan}</p>
              </div>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-label-sm text-text-secondary">Status Kehadiran</p>
                <p className={cn("text-2xl font-bold", presence === "DI LUAR" ? "text-warning" : "text-success")}>
                  {presence}
                </p>
              </div>
              <Badge variant={presence === "DI LUAR" ? "warning" : "success"}>
                {presence}
              </Badge>
            </div>
          </CardContent></Card>
      )}
    </div>
  );
}