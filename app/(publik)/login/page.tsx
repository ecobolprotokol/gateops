"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardDescription, CardContent } from "@/components/ui/card";
import { startAuthentication, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { loginAction, redirectAfterPasskeyLogin } from "@/app/actions/auth";

export default function LoginPage() {
  const router = useRouter();
  const [passkeySupported, setPasskeySupported] = React.useState(false);
  React.useEffect(() => { setPasskeySupported(browserSupportsWebAuthn()); }, []);
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [deferredPrompt, setDeferredPrompt] = React.useState<Event | null>(null);
  const [isInstallable, setIsInstallable] = React.useState(false);

  React.useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstallable(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (isStandalone) {
      setIsInstallable(false);
      setDeferredPrompt(null);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const isIOS =
    typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);

  const isStandalone =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    (deferredPrompt as any).prompt();
    const { outcome } = await (deferredPrompt as any).userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setIsInstallable(false);
    }
  };

  const handlePasskey = async () => {
    setError("");
    setLoading(true);
    try {
      const post = async (body: object) => {
        const res = await fetch("/api/auth/passkey/login", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Login passkey gagal.");
        return data;
      };
      const { options, challengeId } = await post({ action: "options" });
      const response = await startAuthentication({ optionsJSON: options });
      await post({ action: "verify", challengeId, response });
    } catch {
      setError("Login passkey gagal atau dibatalkan. Coba lagi atau gunakan password.");
      setLoading(false);
      return;
    }
    await redirectAfterPasskeyLogin();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Username dan password wajib diisi.");
      return;
    }
    setLoading(true);

    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);

    try {
      const data = await loginAction(formData);

      if (data.error) {
        setError(data.error);
        return;
      }

      router.refresh();
      if (data.mustChangePassword) {
        router.push("/ganti-password");
      } else {
        switch (data.role) {
          case "SUPER_ADMIN":
          case "KOMANDAN":
            router.push("/komando");
            break;
          case "PERSONEL":
            router.push("/beranda");
            break;
          case "PERSIT":
            router.push("/keluarga");
            break;
        }
      }
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <header className="mb-6 text-center">
          <p className="text-sm font-semibold tracking-[0.18em] text-accent">GATEOPS</p>
          <p className="mt-1 text-xs text-text-secondary">Yonzipur 9/LLB</p>
        </header>

        <Card className="overflow-hidden">
          <CardHeader className="space-y-2 pb-5">
            <h1 className="text-2xl font-semibold tracking-tight">Masuk ke GATEOPS</h1>
            <CardDescription>
              Pantau kehadiran dan catat pergerakan personel melalui satu sistem.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {error && (
                <div className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={e => setUsername(e.target.value.toLowerCase())}
                  placeholder="Masukkan username"
                  disabled={loading}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  disabled={loading}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Memeriksa akun..." : "Masuk"}
              </Button>
            </form>
            {passkeySupported && (
              <Button type="button" variant="outline" className="mt-3 w-full" disabled={loading} onClick={handlePasskey}>
                Masuk dengan Passkey
              </Button>
            )}

            <div className="mt-5 space-y-3 border-t border-border pt-4">
              <p className="text-xs font-medium text-text-secondary">Pasang aplikasi</p>
              {isInstallable && !isIOS && deferredPrompt && (
                <Button type="button" variant="outline" className="w-full" onClick={handleInstall}>
                  Instal PWA (Chrome/Edge)
                </Button>
              )}
              {isIOS && !isStandalone && (
                <div className="w-full rounded-lg bg-muted p-3 text-xs text-text-secondary">
                  Tekan <strong>Bagikan</strong> lalu pilih <strong>Di layar utama</strong> untuk
                  memasang GATEOPS.
                </div>
              )}
              <a
                href="https://github.com/ecobolprotokol/gateops/releases/latest/download/gateops-release.apk"
                className="block w-full rounded-lg border border-border px-4 py-2 text-center text-sm font-medium text-accent hover:bg-muted"
              >
                Unduh aplikasi Android (APK)
              </a>
            </div>

            <div className="mt-5 border-t border-border pt-4">
              <Link href="/registrasi-keluarga" className="text-sm font-medium text-accent hover:underline">
                Daftar akun keluarga
              </Link>
              <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                Untuk pendaftaran akun personel, hubungi Super Admin.
              </p>
            </div>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-text-tertiary">
          Batalyon Zeni Tempur 9/Lang-Lang Bhuana
        </p>
      </div>
    </main>
  );
}
