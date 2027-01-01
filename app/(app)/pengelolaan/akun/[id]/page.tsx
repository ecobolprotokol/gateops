import { getAccountByIdAction } from "@/app/actions/account";
import { getSession } from "@/server/auth/session";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AccountRecoveryButton } from "@/components/account-recovery-button";
import { PasskeyPolicyControl } from "@/components/passkey-policy-control";
import { getDb, passkeys } from "@/server/db";
import { and, eq, isNotNull } from "drizzle-orm";
import { ArrowLeft, User, Shield, Calendar } from "lucide-react";

interface AccountDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AccountDetailPage({ params }: AccountDetailPageProps) {
  const { id } = await params;
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const result = await getAccountByIdAction(id);

  if (!result || "error" in result) {
    redirect("/pengelolaan/akun");
  }

  const account = result;

  const isCurrentUser = account.id === session.account.id;
  const verifiedPasskeys = await getDb().select({ id: passkeys.id }).from(passkeys)
    .where(and(eq(passkeys.accountId, account.id), isNotNull(passkeys.lastUsedAt))).limit(1);
  const canManagePasskeyPolicy = session.account.role === "SUPER_ADMIN" && !isCurrentUser && account.role !== "SUPER_ADMIN";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/pengelolaan/akun">
          <Button variant="ghost" size="icon" aria-label="Kembali ke Daftar Akun">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Detail Akun</h1>
          <p className="text-text-secondary mt-1">{account.nama}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Identitas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-16 w-16 rounded-full bg-accent/10 flex items-center justify-center">
                <User className="h-8 w-8 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text-primary">{account.nama}</p>
                <p className="text-text-secondary">@{account.username}</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant={account.role === "SUPER_ADMIN" ? "accent" : "neutral"}>
                  {account.role.replace("_", " ")}
                </Badge>
                <Badge variant={account.status === "AKTIF" ? "success" : "neutral"}>
                  {account.status}
                </Badge>
              </div>
              {account.nrp && (
                <div className="flex items-center gap-2 text-text-secondary">
                  <Shield className="h-4 w-4" />
                  <span>NRP: {account.nrp}</span>
                </div>
              )}
              {account.pangkat && (
                <div className="flex items-center gap-2 text-text-secondary">
                  <span>Pangkat: {account.pangkat}</span>
                </div>
              )}
              {account.jabatan && (
                <div className="flex items-center gap-2 text-text-secondary">
                  <span>Jabatan: {account.jabatan}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informasi Sistem</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-label-sm text-text-secondary">ID Akun</p>
              <p className="font-mono text-sm">{account.id}</p>
            </div>
            <div className="space-y-1.5">
              <p className="text-label-sm text-text-secondary">Dibuat</p>
              <p>{formatDateTime(account.createdAt)}</p>
            </div>
            <div className="space-y-1.5">
              <p className="text-label-sm text-text-secondary">Diperbarui</p>
              <p>{formatDateTime(account.updatedAt)}</p>
            </div>
            {account.mustChangePassword && (
              <div className="space-y-1.5">
                <p className="text-label-sm text-text-secondary">Wajib Ganti Password</p>
                <Badge variant="warning">Ya</Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {canManagePasskeyPolicy && (
          <Card>
            <CardHeader>
              <CardTitle>Kebijakan Keamanan Passkey</CardTitle>
            </CardHeader>
            <CardContent>
              <PasskeyPolicyControl
                accountId={account.id}
                required={account.passkeyRequired}
                canEnable={verifiedPasskeys.length > 0 && account.status === "AKTIF" && !account.mustChangePassword}
              />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Aksi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {!isCurrentUser && (
              <Link href={`/pengelolaan/akun/${account.id}/edit`}>
                <Button className="w-full" asChild>
                  <span>Ubah Data</span>
                </Button>
              </Link>
            )}
            {!isCurrentUser && account.status === "AKTIF" && (
              <form action={async () => {
                const res = await fetch(`/api/accounts/${account.id}/status`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: "NONAKTIF" }),
                });
                if (res.ok) window.location.reload();
              }}>
                <Button variant="outline" className="w-full" type="submit">
                  Nonaktifkan Akun
                </Button>
              </form>
            )}
            {!isCurrentUser && account.status === "NONAKTIF" && (
              <form action={async () => {
                const res = await fetch(`/api/accounts/${account.id}/status`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: "AKTIF" }),
                });
                if (res.ok) window.location.reload();
              }}>
                <Button variant="default" className="w-full" type="submit">
                  Aktifkan Akun
                </Button>
              </form>
            )}
            {!isCurrentUser && account.role !== "SUPER_ADMIN" && session.account.role === "SUPER_ADMIN" && (
              <AccountRecoveryButton accountId={account.id} />
            )}
            {isCurrentUser && (
              <Link href="/pengaturan">
                <Button variant="outline" className="w-full" asChild>
                  Ubah Password Sendiri
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}