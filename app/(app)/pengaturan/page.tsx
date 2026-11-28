
import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getSession } from "@/server/auth/session";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) return null;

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
              <p className="font-medium capitalize">{session.account.role.toLowerCase().replace("_", " ")}</p>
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

      <Card>
        <CardHeader>
          <CardTitle>Keluar</CardTitle>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" asChild>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="w-full">Keluar dari akun</button>
            </form>
          </Button>
        </CardContent></Card>
    </div>
  );
}