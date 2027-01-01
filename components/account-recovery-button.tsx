"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { resetPasswordByAdminAction } from "@/app/actions/auth";

export function AccountRecoveryButton({ accountId }: { accountId: string }) {
  const [busy, setBusy] = useState(false);
  const [temporary, setTemporary] = useState("");
  const [error, setError] = useState("");
  async function recover() {
    if (busy || !window.confirm("Pastikan identitas pemilik akun telah diverifikasi. Reset akan mencabut seluruh passkey dan sesi akun. Lanjutkan?")) return;
    setBusy(true);
    setError("");
    setTemporary("");
    try {
      const result = await resetPasswordByAdminAction(accountId);
      if (result.tempPassword) setTemporary(result.tempPassword);
      else setError(result.error || "Pemulihan gagal.");
    } catch { setError("Pemulihan gagal."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-2">
    <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={recover}>{busy ? "Memproses..." : "Pulihkan Akun / Reset Passkey"}</Button>
    {error && <p role="alert">{error}</p>}
    {temporary && <div role="status" className="space-y-2">
      <p>Password sementara: <strong>{temporary}</strong></p>
      <p className="text-sm">Sampaikan secara aman kepada pemilik akun. Password wajib diganti sebelum mendaftarkan passkey baru.</p>
      <Button type="button" variant="outline" onClick={() => setTemporary("")}>Sembunyikan</Button>
    </div>}
  </div>;
}
