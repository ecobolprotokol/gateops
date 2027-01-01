"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PasskeyRevoke({ credentialId }: { credentialId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function revoke(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/passkey/revoke", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: credentialId, password }),
      });
      const data = await res.json();
      if (!res.ok || data.revoked !== true) throw new Error(data.error || "Pencabutan gagal.");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pencabutan gagal.");
    } finally {
      setPassword("");
      setBusy(false);
    }
  }
  if (!open) return <Button type="button" variant="outline" onClick={() => setOpen(true)}>Cabut Passkey</Button>;
  return <form onSubmit={revoke} className="space-y-2">
    <p>Passkey ini tidak dapat digunakan lagi untuk login. Pastikan Anda masih memiliki akses password.</p>
    <Input aria-label="Konfirmasi password untuk pencabutan" type="password" autoComplete="current-password" required maxLength={1024} value={password} onChange={e => setPassword(e.target.value)} disabled={busy} />
    <Button type="submit" disabled={busy || !password}>Konfirmasi pencabutan</Button>
    <Button type="button" variant="outline" disabled={busy} onClick={() => { setOpen(false); setPassword(""); setError(""); }}>Batal</Button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
