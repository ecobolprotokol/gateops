
import { eq, desc } from "drizzle-orm";
import { getDb, passkeys } from "@/server/db";
import { formatDateTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { getSession } from "@/server/auth/session";
import { PasskeyEnrollment } from "@/components/passkey-enrollment";
import { PasskeyRevoke } from "@/components/passkey-revoke";
import { LogoutButton } from "@/components/logout-button";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) return null;
  const keys = session.account.mustChangePassword ? [] : await getDb().select({ id: passkeys.id, createdAt: passkeys.createdAt, lastUsedAt: passkeys.lastUsedAt, deviceType: passkeys.deviceType, backedUp: passkeys.backedUp }).from(passkeys).where(eq(passkeys.accountId, session.account.id)).orderBy(desc(passkeys.createdAt));

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">Pengaturan</h1>
        <p className="text-text-secondary mt-1">Kelola pengaturan akun Anda</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-label-sm text-text-secondary">Nama</p>
              <p className="font-medium">{session.account.nama}</p>
            </div>
            <div>
              <p className="text-label-sm text-text-secondary">Username</p>
              <p className="font-medium">{session.account.username}</p>
            </div>
            <div>
              <p className="text-label-sm text-text-secondary">Role</p>
              <p className="font-medium capitalize">{session.account.role === "PERSIT" ? "Keluarga" : session.account.role.toLowerCase().replace("_", " ")}</p>
            </div>
            {session.account.nrp && (
              <div>
                <p className="text-label-sm text-text-secondary">NRP</p>
                <p className="font-medium">{session.account.nrp}</p>
              </div>
            )}
          </div>
        </CardContent></Card>

      <Card>
        <CardHeader>
          <CardTitle>Ganti Password</CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <a href="/ganti-password">Ubah Password</a>
          </Button>
        </CardContent></Card>

      {!session.account.mustChangePassword && (
        <Card>
          <CardHeader><CardTitle>Keamanan Passkey</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="font-medium">{keys.length} passkey terdaftar</p>
            {keys.map((key, index) => (
              <div key={key.id} className="rounded-md border p-3 text-sm space-y-1">
                <p className="font-medium">Passkey {index + 1}</p>
                <p>{key.deviceType === "multiDevice" ? "Multi-perangkat" : "Perangkat tunggal"} · {key.backedUp ? "Dicadangkan" : "Belum dicadangkan"}</p>
                <p>Terdaftar: {formatDateTime(key.createdAt)}</p>
                <p>Terakhir digunakan: {key.lastUsedAt ? formatDateTime(key.lastUsedAt) : "Belum pernah"}</p>
                {keys.length > 1 ? <PasskeyRevoke credentialId={key.id} /> : <p className="text-text-secondary">Passkey terakhir dilindungi. Daftarkan Passkey tambahan sebelum mencabutnya.</p>}
              </div>
            ))}
            <PasskeyEnrollment hasPasskey={keys.length > 0} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Keluar</CardTitle>
        </CardHeader>
        <CardContent>
          <LogoutButton />
        </CardContent></Card>
    </div>
  );
}