"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { loginAction } from "@/app/actions/auth";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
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
      setError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-slate-950 text-slate-900">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-sky-500/20 blur-3xl" />
        <div className="absolute -bottom-48 right-[-5rem] h-[34rem] w-[34rem] rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)] lg:items-center lg:gap-16 lg:px-10">
        <section className="mx-auto mb-8 w-full max-w-xl text-center text-white lg:mb-0 lg:text-left">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium tracking-wide text-sky-100 shadow-sm backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            SISTEM MONITORING TERPADU
          </div>
          <div className="mb-4 flex items-center justify-center gap-3 lg:justify-start">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-lg font-black tracking-tight text-white shadow-lg backdrop-blur">
              G
            </div>
            <div className="text-left">
              <p className="text-2xl font-extrabold tracking-[0.18em]">GATEOPS</p>
              <p className="text-[10px] font-medium tracking-[0.24em] text-sky-200">GATE OPERATION SYSTEM</p>
            </div>
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            Kendali pergerakan,<br className="hidden lg:block" /> dalam satu sistem.
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-slate-300 sm:text-base lg:mx-0">
            Pantau aktivitas personel dan keluarga, kelola akses gerbang, serta lihat informasi lokasi dalam satu platform terpadu.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2 lg:justify-start">
            {["Data Personel", "Data Keluarga", "GPS Tracking"].map(item => (
              <span key={item} className="rounded-lg border border-white/15 bg-white/[0.07] px-3 py-2 text-xs font-medium text-slate-200 backdrop-blur">
                {item}
              </span>
            ))}
          </div>
        </section>

        <Card className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border-0 bg-white shadow-[0_24px_80px_rgba(2,8,23,0.35)] lg:max-w-none">
          <CardHeader className="space-y-2 px-6 pb-3 pt-7 sm:px-8 sm:pt-8">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-600" />
              Akses akun
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">Selamat datang</CardTitle>
            <CardDescription className="text-sm text-slate-500">Masuk menggunakan akun GateOps Anda.</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-7 sm:px-8 sm:pb-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-center text-sm text-red-700" role="alert">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm font-semibold text-slate-700">Username</Label>
                <Input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={e => setUsername(e.target.value.toLowerCase())}
                  placeholder="Masukkan username"
                  disabled={loading}
                  required
                  className="h-12 rounded-xl border-slate-200 bg-slate-50 px-4 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-semibold text-slate-700">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  disabled={loading}
                  required
                  className="h-12 rounded-xl border-slate-200 bg-slate-50 px-4 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-500"
                />
              </div>
              <Button type="submit" className="h-12 w-full rounded-xl bg-sky-700 text-base font-semibold shadow-lg shadow-sky-900/15 transition hover:bg-sky-800" disabled={loading}>
                {loading ? "Memproses..." : "Masuk ke GateOps"}
              </Button>
            </form>
            <div className="mt-6 border-t border-slate-100 pt-5">
              <Link href="/registrasi-keluarga" className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800 hover:underline">
                Registrasi Keluarga <span aria-hidden="true">→</span>
              </Link>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Belum punya akun personel? Hubungi Super Admin untuk proses pendaftaran.
              </p>
            </div>
          </CardContent>
        </Card>
        <p className="mt-8 text-center text-[11px] tracking-wide text-slate-500 lg:col-span-2 lg:mt-10">
          GATEOPS · SISTEM MONITORING DAN PENGELOLAAN AKSES
        </p>
      </div>
    </main>
  );
}