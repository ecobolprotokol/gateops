"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { factoryResetAction } from "@/app/actions/factory-reset";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, ShieldAlert } from "lucide-react";

export default function FactoryResetPage() {
  const router = useRouter();
  const [confirmation, setConfirmation] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  async function handleReset() {
    if (!window.confirm("PERINGATAN TERAKHIR: Seluruh data selain akun Admin Utama akan dihapus permanen. Lanjutkan?")) return;
    setBusy(true);
    setError("");
    try {
      const result = await factoryResetAction(confirmation);
      if (result?.error) {
        setError(result.error);
        setBusy(false);
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Reset gagal. Tidak ada perubahan yang dikonfirmasi. Periksa koneksi lalu coba kembali.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Reset Data Pabrik</h1>
        <p className="mt-1 text-sm text-text-secondary">Kembalikan GateOps ke kondisi awal dengan mempertahankan akun Admin Utama yang sedang login.</p>
      </div>
      <Card className="border-danger/40">
        <CardHeader>
          <div className="flex items-center gap-2 text-danger"><ShieldAlert className="h-5 w-5" /><CardTitle>Penghapusan permanen</CardTitle></div>
          <CardDescription>Tindakan ini tidak dapat dibatalkan.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="rounded-lg bg-danger/5 p-3 text-text-primary">
            <p className="mb-2 flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4 text-danger" />Data yang akan dihapus</p>
            <ul className="list-disc space-y-1 pl-5 text-text-secondary">
              <li>Semua akun selain Admin Utama yang sedang login</li>
              <li>Riwayat keluar-masuk dan Audit Log</li>
              <li>Data GPS dan tautan Keluarga</li>
              <li>Seluruh Gate, token QR, dan tautan pendaftaran</li>
              <li>Sesi login dan batas percobaan login lainnya</li>
            </ul>
          </div>
          <p className="font-medium">Akun Admin Utama, username, dan password tetap dipertahankan.</p>
          <div className="space-y-2">
            <label htmlFor="factory-confirm" className="font-medium">Ketik persis: RESET DATA PABRIK GATEOPS</label>
            <Input id="factory-confirm" value={confirmation} onChange={e => setConfirmation(e.target.value)} placeholder="RESET DATA PABRIK GATEOPS" disabled={busy} />
          </div>
          {error && <p role="alert" className="text-danger">{error}</p>}
          <Button variant="destructive" className="w-full" disabled={busy || confirmation !== "RESET DATA PABRIK GATEOPS"} onClick={handleReset}>
            {busy ? "Menghapus data..." : "Reset Data Pabrik Sekarang"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
