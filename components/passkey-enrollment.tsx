"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasskeyEnrollment() {
  const router = useRouter();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  useEffect(() => { setSupported(browserSupportsWebAuthn()); }, []);
  async function enroll(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setMessage("");
    setSuccess(false);
    try {
      const post = async (body: object) => {
        const res = await fetch("/api/auth/passkey/register", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Registrasi gagal.");
        return data;
      };
      const { options, challengeId } = await post({ action: "options", password });
      setPassword("");
      const response = await startRegistration({ optionsJSON: options });
      const result = await post({ action: "verify", challengeId, response });
      if (result.verified !== true) throw new Error("Verifikasi gagal.");
      setSuccess(true);
      setMessage("Passkey berhasil didaftarkan. Anda dapat menggunakannya saat login berikutnya.");
      router.refresh();
    } catch {
      setMessage("Pendaftaran gagal atau dibatalkan. Periksa password dan coba lagi.");
    } finally {
      setPassword("");
      setBusy(false);
    }
  }
  if (supported === null) return null;
  if (!supported) return <p className="text-sm text-text-secondary">Browser ini belum mendukung passkey. Gunakan browser yang kompatibel.</p>;
  return (
    <form onSubmit={enroll} className="space-y-3">
      <p className="text-sm text-text-secondary">Daftarkan passkey untuk masuk menggunakan biometrik, PIN perangkat, atau kunci keamanan. Password tetap tersedia selama migrasi.</p>
      <Label htmlFor="passkey-password">Konfirmasi password saat ini</Label>
      <Input id="passkey-password" type="password" autoComplete="current-password" required maxLength={1024} value={password} onChange={e => setPassword(e.target.value)} disabled={busy} />
      <Button type="submit" disabled={busy || !password}>{busy ? "Mendaftarkan..." : "Daftarkan Passkey"}</Button>
      {message && <p role={success ? "status" : "alert"} className="text-sm">{message}</p>}
    </form>
  );
}
