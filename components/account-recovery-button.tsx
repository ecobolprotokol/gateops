"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { startPasskeyRecoveryAction } from "@/app/actions/auth";

export function AccountRecoveryButton({ accountId }: { accountId: string }) {
  const [busy, setBusy] = useState(false);
  const [recoveryUrl, setRecoveryUrl] = useState("");
  const [error, setError] = useState("");
  async function recover() {
    if (busy || !window.confirm("Pastikan identitas pemilik akun telah diverifikasi. Proses ini langsung mencabut seluruh Passkey dan sesi aktif akun. Lanjutkan?")) return;
    setBusy(true);
    setError("");
    setRecoveryUrl("");
    try {
      const result = await startPasskeyRecoveryAction(accountId);
      if ("token" in result) setRecoveryUrl(window.location.origin + "/pemulihan-passkey?token=" + encodeURIComponent(result.token));
      else setError(result.error || "Pemulihan gagal.");
    } catch { setError("Pemulihan gagal."); }
    finally { setBusy(false); }
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(recoveryUrl); }
    catch { setError("Tidak dapat menyalin tautan. Salin tautan yang ditampilkan secara manual."); }
  }
  return <div className="space-y-2">
    <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={recover}>
      {busy ? "Memproses..." : "Terbitkan Tautan Pemulihan Passkey"}
    </Button>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    {recoveryUrl && <div role="status" className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">Tautan pemulihan berlaku 15 menit dan hanya sekali pakai.</p>
      <textarea readOnly value={recoveryUrl} className="w-full rounded border bg-background p-2 text-xs" rows={4} />
      <Button type="button" variant="outline" className="w-full" onClick={copyLink}>Salin Tautan Pemulihan</Button>
      <p className="text-xs text-text-secondary">Kirimkan hanya kepada pemilik akun setelah verifikasi identitas. Jangan kirim melalui grup atau kanal publik.</p>
    </div>}
  </div>;
}
