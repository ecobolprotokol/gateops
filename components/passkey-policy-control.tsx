"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { setAccountPasskeyPolicyAction } from "@/app/actions/account";

export function PasskeyPolicyControl({ accountId, required, canEnable }: {
  accountId: string; required: boolean; canEnable: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function change() {
    if (busy) return;
    const next = !required;
    const prompt = next
      ? "Aktifkan kewajiban Passkey? Login password akan ditolak untuk akun ini. Pastikan pemilik akun sudah berhasil login dengan Passkey."
      : "Nonaktifkan kewajiban Passkey? Login password akan tersedia kembali untuk akun ini.";
    if (!window.confirm(prompt)) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await setAccountPasskeyPolicyAction(accountId, next);
      if (!("success" in result) || !result.success) {
        setMessage(result.error || "Gagal mengubah kebijakan.");
        return;
      }
      setMessage(next ? "Kebijakan Passkey wajib telah diaktifkan." : "Login password telah diizinkan kembali.");
      router.refresh();
    } catch {
      setMessage("Koneksi gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-2">
      <p className="text-sm">{required ? "Aktif: akun wajib menggunakan Passkey saat login." : "Nonaktif: akun masih dapat menggunakan password."}</p>
      <Button type="button" variant={required ? "outline" : "default"} className="w-full"
        disabled={busy || (!required && !canEnable)} onClick={change}>
        {busy ? "Memproses..." : required ? "Izinkan Login Password" : "Wajibkan Login dengan Passkey"}
      </Button>
      {!required && !canEnable && <p className="text-xs text-text-secondary">Aktifkan setelah akun memiliki Passkey yang sudah berhasil digunakan.</p>}
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
