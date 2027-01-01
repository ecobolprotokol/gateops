"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { startAuthentication } from "@simplewebauthn/browser";

export function PasskeyRevoke({ credentialId }: { credentialId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function revoke(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const post = async (body: object) => {
      const res = await fetch("/api/auth/passkey/revoke", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, id: credentialId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Pencabutan gagal.");
      return data;
      };
      const auth = await post({ action: "reauth-options" });
      const response = await startAuthentication({ optionsJSON: auth.options });
      const data = await post({ action: "reauth-verify", challengeId: auth.challengeId, response });
      if (data.revoked !== true) throw new Error("Pencabutan gagal.");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pencabutan gagal.");
    } finally {
      setBusy(false);
    }
  }
  if (!open) return <Button type="button" variant="outline" onClick={() => setOpen(true)}>Cabut Passkey</Button>;
  return <form onSubmit={revoke} className="space-y-2">
    <p>Passkey ini tidak dapat digunakan lagi untuk login. Pastikan Anda masih memiliki Passkey lain yang dapat digunakan.</p>
    <p>Konfirmasi menggunakan Passkey terdaftar.</p>
    <Button type="submit" disabled={busy || !password}>Konfirmasi pencabutan</Button>
    <Button type="button" variant="outline" disabled={busy} onClick={() => { setOpen(false); setError(""); }}>Batal</Button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
