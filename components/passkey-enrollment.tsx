"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { browserSupportsWebAuthn, startRegistration, startAuthentication } from "@simplewebauthn/browser";
import { Button } from "@/components/ui/button";

export function PasskeyEnrollment({ hasPasskey = false }: { hasPasskey?: boolean }) {
  const router = useRouter();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  useEffect(() => { setSupported(browserSupportsWebAuthn()); }, []);

  async function enroll(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !hasPasskey) return;
    setBusy(true);
    setMessage("");
    setSuccess(false);
    try {
      const post = async (body: object) => {
        const res = await fetch("/api/auth/passkey/register", {
          method: "POST", headers: { "Content-Type": "application/json" },
          cache: "no-store", body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Registrasi gagal.");
        return data;
      };
      const auth = await post({ action: "reauth-options" });
      const assertion = await startAuthentication({ optionsJSON: auth.options });
      const registration = await post({ action: "reauth-verify", challengeId: auth.challengeId, response: assertion });
      const response = await startRegistration({ optionsJSON: registration.options });
      const result = await post({ action: "verify", challengeId: registration.challengeId, response });
      if (result.verified !== true) throw new Error("Verifikasi gagal.");
      setSuccess(true);
      setMessage("Passkey berhasil didaftarkan.");
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Pendaftaran gagal atau dibatalkan. Coba lagi.");
    } finally { setBusy(false); }
  }

  if (supported === null) return null;
  if (!supported) return <p className="text-sm text-text-secondary">Browser ini belum mendukung Passkey. Gunakan browser yang kompatibel.</p>;
  if (!hasPasskey) return <p className="text-sm text-text-secondary">Tidak ada Passkey aktif. Hubungi Super Admin untuk pemulihan akun dan pendaftaran Passkey baru.</p>;
  return <form onSubmit={enroll} className="space-y-3">
    <p className="text-sm text-text-secondary">Tambahkan Passkey pada perangkat lain. Konfirmasi menggunakan Passkey yang sudah terdaftar.</p>
    <Button type="submit" disabled={busy}>{busy ? "Mendaftarkan..." : "Daftarkan Passkey Tambahan"}</Button>
    {message && <p role={success ? "status" : "alert"} className="text-sm">{message}</p>}
  </form>;
}
