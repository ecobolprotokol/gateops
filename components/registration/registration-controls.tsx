"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  enableRegistrationLinkAction,
  disableRegistrationLinkAction,
  regenerateRegistrationLinkAction,
} from "@/app/actions/registration";
import {
  approveRegistrationAction,
  rejectRegistrationAction,
} from "@/app/actions/personnel";

export function RegistrationLinkControls({ isEnabled }: { isEnabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [registrationUrl, setRegistrationUrl] = React.useState("");

  async function run(action: "enable" | "disable" | "regenerate") {
    setBusy(true);
    setMessage("");
    try {
      const result =
        action === "enable"
          ? await enableRegistrationLinkAction()
          : action === "disable"
            ? await disableRegistrationLinkAction()
            : await regenerateRegistrationLinkAction();

      if ("error" in result) {
        setMessage(String(result.error));
      } else if ("token" in result) {
        setRegistrationUrl(`${window.location.origin}/daftar/${String(result.token)}`);
        setMessage("Link pendaftaran berhasil dibuat. Salin dan bagikan link ini.");
      } else {
        setRegistrationUrl("");
        setMessage("Link pendaftaran berhasil dinonaktifkan.");
      }
      router.refresh();
    } catch {
      setMessage("Gagal memperbarui link pendaftaran. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {isEnabled ? (
          <>
            <Button type="button" variant="outline" disabled={busy} onClick={() => run("disable")}>
              {busy ? "Memproses..." : "Nonaktifkan"}
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => run("regenerate")}>
              Buat Ulang Link
            </Button>
          </>
        ) : (
          <Button type="button" disabled={busy} onClick={() => run("enable")}>
            {busy ? "Memproses..." : "Nyalakan Pendaftaran"}
          </Button>
        )}
      </div>
      {message && <p className="text-sm text-text-secondary" role="status">{message}</p>}
      {registrationUrl && (
        <div className="flex flex-wrap items-center gap-2">
          <input readOnly value={registrationUrl} className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm" aria-label="Link pendaftaran" />
          <Button type="button" variant="outline" onClick={async () => {
            try {
              await navigator.clipboard.writeText(registrationUrl);
              setMessage("Link berhasil disalin.");
            } catch {
              setMessage("Tidak dapat menyalin otomatis. Salin link dari kolom di atas.");
            }
          }}>Salin Link</Button>
        </div>
      )}
    </div>
  );
}

export function RegistrationApprovalActions({ personnelId }: { personnelId: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");

  async function decide(approved: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const result = approved
        ? await approveRegistrationAction(personnelId)
        : await rejectRegistrationAction(personnelId);
      if ("error" in result) setMessage(String(result.error ?? "Terjadi kesalahan."));
      else router.refresh();
    } catch {
      setMessage("Gagal memproses pendaftaran. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button type="button" size="sm" disabled={busy} onClick={() => decide(true)}>
        Setujui
      </Button>
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => decide(false)}>
        Tolak
      </Button>
      {message && <span className="basis-full text-xs text-danger">{message}</span>}
    </div>
  );
}
