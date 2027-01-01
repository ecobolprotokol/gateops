"use client";

import * as React from "react";
import Link from "next/link";
import { PageGuide } from "@/components/help/page-guide";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardDescription, CardContent } from "@/components/ui/card";
import { startAuthentication, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { redirectAfterPasskeyLogin } from "@/app/actions/auth";

export default function LoginPage() {
  const [supported, setSupported] = React.useState(false);
  const [nativeAndroid, setNativeAndroid] = React.useState(false);
  const [error, setError] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [legacyLogin, setLegacyLogin] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [deferredPrompt, setDeferredPrompt] = React.useState<Event | null>(null);
  const [installable, setInstallable] = React.useState(false);

  React.useEffect(() => {
    setSupported(browserSupportsWebAuthn());
    const bridge = (window as Window & { GateOpsAndroid?: { isAndroid?: () => boolean } }).GateOpsAndroid;
    setNativeAndroid(bridge?.isAndroid?.() === true);
    const before = (e: Event) => { e.preventDefault(); setDeferredPrompt(e); setInstallable(true); };
    const installed = () => { setDeferredPrompt(null); setInstallable(false); };
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", installed);
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) { setInstallable(false); setDeferredPrompt(null); }
    return () => {
      window.removeEventListener("beforeinstallprompt", before);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  const isIOS = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  async function install() {
    if (!deferredPrompt) return;
    (deferredPrompt as any).prompt();
    const { outcome } = await (deferredPrompt as any).userChoice;
    if (outcome === "accepted") { setDeferredPrompt(null); setInstallable(false); }
  }

  async function login() {
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const post = async (body: object) => {
        const res = await fetch("/api/auth/passkey/login", {
          method: "POST", headers: { "Content-Type": "application/json" },
          cache: "no-store", body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Login Passkey gagal.");
        return data;
      };
      const { options, challengeId } = await post(legacyLogin ? { action: "options", username } : { action: "options" });
      const response = await startAuthentication({ optionsJSON: options });
      await post({ action: "verify", challengeId, response });
      await redirectAfterPasskeyLogin();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login Passkey gagal atau dibatalkan. Coba lagi.");
      setLoading(false);
    }
  }

  return <main className="flex min-h-dvh items-start justify-center bg-background px-4 pb-8 pt-8 sm:pt-12 lg:items-center lg:py-16">
    <div className="w-full max-w-md">
      <header className="mb-6 text-center">
        <p className="text-sm font-semibold tracking-[0.18em] text-accent">GATEOPS</p>
        <p className="mt-1 text-xs text-text-secondary">Yonzipur 9/LLB</p>
      </header>
      <Card className="overflow-hidden">
        <CardHeader className="space-y-2 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight">Masuk ke GATEOPS</h1>
          <CardDescription>Autentikasi aman menggunakan Passkey perangkat Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && <div className="mb-4 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{error}</div>}
          {legacyLogin && <>
          <label htmlFor="passkey-username" className="mb-2 block text-sm font-medium">Username akun</label>
          <input
            id="passkey-username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Masukkan username"
            className="mb-3 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-accent"
            required
            maxLength={32}
          />
          </>}
          <Button type="button" className="w-full" disabled={!supported || loading || (legacyLogin && !/^[a-z][a-z0-9._]{2,31}$/i.test(username.trim()))} onClick={login}>
            {loading ? "Memverifikasi Passkey..." : "Masuk dengan Passkey"}
          </Button>
          <button type="button" disabled={loading} className="mt-3 w-full text-center text-xs text-accent" onClick={() => { setLegacyLogin(!legacyLogin); setError(""); }}>{legacyLogin ? "Masuk tanpa username" : "Passkey tidak muncul? Gunakan username"}</button>
          {!supported && <p className="mt-3 text-center text-xs text-text-secondary">Browser ini belum mendukung Passkey. Gunakan browser modern pada perangkat Anda.</p>}
          <p className="mt-3 text-center text-xs text-text-secondary">Tidak bisa mengakses Passkey? Hubungi Super Admin untuk pemulihan akun.</p>
          {!nativeAndroid && <div className="mt-5 space-y-3 border-t border-border pt-4">
            <p className="text-xs font-medium text-text-secondary">Pasang aplikasi</p>
            {installable && !isIOS && deferredPrompt && <Button type="button" variant="outline" className="w-full" onClick={install}>Instal PWA (Chrome/Edge)</Button>}
            {isIOS && !standalone && <div className="w-full rounded-lg bg-muted p-3 text-xs text-text-secondary">Tekan <strong>Bagikan</strong> lalu pilih <strong>Di layar utama</strong> untuk memasang GATEOPS.</div>}
            <a href="https://github.com/ecobolprotokol/gateops/releases/latest/download/gateops-release.apk" className="block w-full rounded-lg border border-border px-4 py-2 text-center text-sm font-medium text-accent hover:bg-muted">Unduh aplikasi Android (APK)</a>
          </div>}
          <div className="mt-5 border-t border-border pt-4">
            <Link href="/registrasi-keluarga" className="text-sm font-medium text-accent hover:underline">Daftar akun keluarga</Link>
            <p className="mt-2 text-xs leading-relaxed text-text-secondary">Untuk pendaftaran akun personel, hubungi Super Admin.</p>
          </div>
        </CardContent>
      </Card>
      <div className="mt-4"><PageGuide /></div>
      <p className="mt-6 text-center text-xs text-text-tertiary">Batalyon Zeni Tempur 9/Lang-Lang Bhuana</p>
    </div>
  </main>;
}
