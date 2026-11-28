"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const initialState = { error: "", loading: false };

function loginAction(prevState: typeof initialState, formData: FormData) {
  return prevState;
}

export default function LoginPage() {
  const router = useRouter();
  const [state, formAction] = useActionState(loginAction, initialState);
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "Terjadi kesalahan");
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
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-page-title">GATEOPS</CardTitle>
          <CardDescription>Masuk untuk memulai</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm text-center" role="alert">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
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
              {loading ? "Memproses..." : "Masuk"}
            </Button>
          </form>
          <div className="mt-6 space-y-2 text-sm text-text-secondary">
            <Link href="/registrasi-persit" className="text-accent hover:underline">
              Registrasi Keluarga (Persit)
            </Link>
            <p>Belum punya akun? Hubungi Super Admin untuk pendaftaran personel.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}