"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startRegistration } from "@simplewebauthn/browser";
import { Button } from "@/components/ui/button";

export function PasskeyRecoveryEnrollment({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function enroll() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const post = async (body: object) => {
        const response = await fetch("/api/auth/passkey/recovery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ ...body, token }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Pemulihan Passkey gagal.");
        return data;
      };
      const { options, challengeId } = await post({ action: "options" });
      const credential = await startRegistration({ optionsJSON: options });
      await post({ action: "verify", challengeId, response: credential });
      router.replace("/login?recovery=success");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pemulihan Passkey gagal.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-3">
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <Button className="w-full" disabled={busy} onClick={enroll}>
      {busy ? "Mendaftarkan Passkey..." : "Daftarkan Passkey Baru"}
    </Button>
  </div>;
}
