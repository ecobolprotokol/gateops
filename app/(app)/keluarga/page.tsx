import { getPersitDashboardAction } from "@/app/actions/persit";
import { getSession } from "@/server/auth/session";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { User, ShieldCheck, Phone } from "lucide-react";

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
            <ShieldCheck className="w-8 h-8 mx-auto text-text-tertiary mb-3" />
            <p className="text-sm text-text-secondary">Tidak dapat memuat data keluarga. Periksa koneksi, lalu muat ulang halaman.</p>
          </CardContent></Card>
      </div>
    );
  }

  const { link, personnel, presence } = dashboard;
  const isApproved = link.status === "DISETUJUI";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-page-title font-semibold tracking-tight">Keluarga</h1>
        <p className="text-sm text-text-secondary">Pantau status personel yang terhubung</p>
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
            } className="px-4 py-2">
              {link.status === "MENUNGGU" ? "Menunggu Verifikasi" : link.status === "DISETUJUI" ? "Disetujui" : "Ditolak"}
            </Badge>
            {link.status === "MENUNGGU" && (
              <p className="text-text-secondary">Pengajuan pengaitan menunggu verifikasi Super Admin.</p>
            )}
            {link.status === "DITOLAK" && (
              <p className="text-text-secondary">Pengajuan pengaitan ditolak. Hubungi Super Admin.</p>
            )}
          </div>
          {isApproved && (
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-secondary">Dapat memantau status kehadiran personel</span>
              <Badge variant="success">Aktif</Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {isApproved && personnel && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Data Personel</CardTitle>
              <Badge variant="neutral">KELUARGA &bull; PERSONEL</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-center gap-3 p-2 rounded-lg border bg-background/50">
                <User className="w-5 h-5 text-text-secondary" />
                <div>
                  <p className="text-label-sm text-text-secondary">NRP</p>
                  <p className="font-medium">{personnel.nrp ?? "—"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 rounded-lg border bg-background/50">
                <User className="w-5 h-5 text-text-secondary" />
                <div>
                  <p className="text-label-sm text-text-secondary">Nama</p>
                  <p className="font-medium">{personnel.nama ?? "—"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 rounded-lg border bg-background/50">
                <User className="w-5 h-5 text-text-secondary" />
                <div>
                  <p className="text-label-sm text-text-secondary">Pangkat</p>
                  <p>{personnel.pangkat ?? "—"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 rounded-lg border bg-background/50">
                <User className="w-5 h-5 text-text-secondary" />
                <div>
                  <p className="text-label-sm text-text-secondary">Jabatan</p>
                  <p>{personnel.jabatan ?? "—"}</p>
                </div>
              </div>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-label-sm text-text-secondary">Status Kehadiran</p>
                <p className={cn("text-2xl font-bold", presence === "DI LUAR" ? "text-warning" : "text-success")}>
                  {presence === "DI LUAR" ? "Di Luar" : "Di Dalam"}
                </p>
              </div>
              <Badge variant={presence === "DI LUAR" ? "warning" : "success"} className="px-4 py-2">
                {presence === "DI LUAR" ? "DI LUAR" : "DI DALAM"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {!personnel && link.status === "DISETUJUI" && (
        <Card>
          <CardContent className="py-8 text-center">
            <Phone className="w-8 h-8 mx-auto text-text-tertiary mb-3" />
            <h3 className="text-sm font-medium text-text-primary mb-1">Personel belum terhubung</h3>
            <p className="text-sm text-text-secondary mb-4">
              Akun Persit disetujui tetapi belum ada personel yang ditautkan. Hubungi Super Admin untuk menyambungkan pengaitan.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
