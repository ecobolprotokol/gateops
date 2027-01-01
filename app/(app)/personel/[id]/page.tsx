import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getPersonnelById } from "@/server/domain/personnel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function PersonnelDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) notFound();
  requirePermission(session.account, "personnel:read");
  const { id } = await params;
  const personnel = await getPersonnelById(id);
  if (!personnel) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Detail Personel</h1>
          <p className="mt-1 text-text-secondary">Informasi akun dan identitas personel.</p>
        </div>
        <Button asChild variant="outline"><Link href={`/personel/${personnel.id}/edit`}>Edit Personel</Link></Button>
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
    </div>
  );
}
