"use client";

import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PasskeyRecoveryEnrollment } from "@/components/passkey-recovery-enrollment";

export function PasskeyRecoveryPage() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Pemulihan Akun GATEOPS</CardTitle>
        <CardDescription>Daftarkan Passkey baru pada perangkat ini. Tautan pemulihan hanya dapat digunakan sekali dan berlaku selama 15 menit.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {token.length >= 32
          ? <PasskeyRecoveryEnrollment token={token} />
          : <p role="alert" className="text-sm text-danger">Tautan pemulihan tidak valid. Hubungi Super Admin untuk meminta tautan baru.</p>}
      </CardContent>
    </Card>
  </main>;
}
