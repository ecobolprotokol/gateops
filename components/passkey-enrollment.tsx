"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { browserSupportsWebAuthn, startRegistration, startAuthentication } from "@simplewebauthn/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasskeyEnrollment({ hasPasskey = false }: { hasPasskey?: boolean }) {
  const router = useRouter();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  useEffect(() => { setSupported(browserSupportsWebAuthn()); }, []);
  async function enroll(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (!hasPasskey && !password)) return;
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
      const registration = hasPasskey ? await (async () => {
        const auth = await post({ action: "reauth-options" });
        const response = await startAuthentication({ optionsJSON: auth.options });
        return post({ action: "reauth-verify", challengeId: auth.challengeId, response });
      })() : await post({ action: "options", password });
      const { options, challengeId } = registration;
      setPassword("");
      const response = await startRegistration({ optionsJSON: options });
      const result = await post({ action: "verify", challengeId, response });
      if (result.verified !== true) throw new Error("Verifikasi gagal.");
      setSuccess(true);
      setMessage("Passkey berhasil didaftarkan. Anda dapat menggunakannya saat login berikutnya.");
      router.refresh();
    } catch {
      setMessage("Pendaftaran gagal atau dibatalkan. Periksa metode verifikasi dan coba lagi.");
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
      {!hasPasskey && <>
      <Label htmlFor="passkey-password">Konfirmasi password saat ini</Label>
      <Input id="passkey-password" type="password" autoComplete="current-password" required maxLength={1024} value={password} onChange={e => setPassword(e.target.value)} disabled={busy} />
      </>}
      {hasPasskey && <p className="text-sm">Konfirmasi menggunakan Passkey yang sudah terdaftar.</p>}
      <Button type="submit" disabled={busy || (!hasPasskey && !password)}>{busy ? "Mendaftarkan..." : "Daftarkan Passkey"}</Button>
      {message && <p role={success ? "status" : "alert"} className="text-sm">{message}</p>}
    </form>
  );
}
