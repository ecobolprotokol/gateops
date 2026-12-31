import { getPersitDashboardAction } from "@/app/actions/persit";
import { getSession } from "@/server/auth/session";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { User, ShieldCheck, Phone, ArrowRight } from "lucide-react";
import Link from "next/link";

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
        <div className="flex flex-col gap-2">
          <h1 className="text-page-title font-semibold tracking-tight">Keluarga</h1>
          <p className="text-sm text-text-secondary">Pantau status personel yang terhubung</p>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <ShieldCheck className="w-10 h-10 mx-auto text-text-tertiary mb-3" />
            <p className="text-sm text-text-secondary">Tidak dapat memuat data keluarga. Periksa koneksi, lalu muat ulang halaman.</p>
          </CardContent>
        </Card>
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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Badge variant={
              link.status === "MENUNGGU" ? "warning" :
              link.status === "DISETUJUI" ? "success" : "danger"
            } className="w-fit px-4 py-2 text-sm">
              {link.status === "MENUNGGU" ? "Menunggu Verifikasi" : link.status === "DISETUJUI" ? "Disetujui" : "Ditolak"}
            </Badge>
            {link.status === "MENUNGGU" && (
              <p className="text-sm text-text-secondary">Pengajuan pengaitan menunggu verifikasi Super Admin.</p>
            )}
            {link.status === "DITOLAK" && (
              <p className="text-sm text-text-secondary">Pengajuan pengaitan ditolak. Hubungi Super Admin.</p>
            )}
          </div>
          {isApproved && (
            <div className="flex items-center justify-between rounded-lg border bg-background/50 px-4 py-3">
              <span className="text-sm font-medium text-text-secondary">Dapat memantau status kehadiran personel</span>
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
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: "NRP", value: personnel.nrp ?? "—" },
                { label: "Nama", value: personnel.nama ?? "—" },
                { label: "Pangkat", value: personnel.pangkat ?? "—" },
                { label: "Jabatan", value: personnel.jabatan ?? "—" },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-3 rounded-lg border bg-background/50 p-3">
                  <User className="h-5 w-5 shrink-0 text-text-secondary" />
                  <div className="min-w-0">
                    <p className="text-label-sm text-text-secondary">{item.label}</p>
                    <p className="truncate font-medium text-text-primary">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
            <Separator />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border bg-background/50 p-4">
              <div>
                <p className="text-label-sm text-text-secondary">Status Kehadiran</p>
                <p className={cn("text-2xl font-bold", presence === "DI LUAR" ? "text-warning" : "text-success")}>
                  {presence === "DI LUAR" ? "Di Luar" : "Di Dalam"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={presence === "DI LUAR" ? "warning" : "success"} className="px-4 py-2">
                  {presence === "DI LUAR" ? "DI LUAR" : "DI DALAM"}
                </Badge>
                {presence === "DI LUAR" && (
                  <Link href="/berita">
                    <Button variant="ghost" size="sm" className="gap-1">
                      Berita <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!personnel && link.status === "DISETUJUI" && (
        <Card>
          <CardContent className="py-8 text-center">
            <Phone className="w-10 h-10 mx-auto text-text-tertiary mb-3" />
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
