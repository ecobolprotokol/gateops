"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PageGuide } from "@/components/help/page-guide";
import { AlertCircle, CheckCircle } from "lucide-react";

export default function SetupPage() {
  const router = useRouter();
  const [formData, setFormData] = React.useState({
    code: "",
    nama: "",
    username: "",
    password: "",
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [setupComplete, setSetupComplete] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/setup/check")
      .then(res => res.json())
      .then(data => {
        if (data.hasSuperAdmin) {
          setSetupComplete(true);
        }
      })
      .catch(() => {});
  }, []);

  const validateField = (name: string, value: string) => {
    switch (name) {
      case "code":
        if (!value) return "Kode setup wajib diisi";
        return "";
      case "nama":
        if (!value) return "Nama wajib diisi";
        if (value.length < 3 || value.length > 100) return "Nama 3-100 karakter";
        return "";
      case "username":
        if (!value) return "Username wajib diisi";
        if (!/^[a-z][a-z0-9._]{2,31}$/.test(value)) return "Username tidak valid";
        return "";
      case "password":
        if (!value) return "Password wajib diisi";
        if (value.length > 256) return "Password maksimal 256 karakter";
        return "";
      default:
        return "";
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const newErrors: Record<string, string> = {};
    Object.keys(formData).forEach(key => {
      const err = validateField(key, formData[key as keyof typeof formData]);
      if (err) newErrors[key] = err;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "Setup gagal");
        return;
      }

      setSetupComplete(true);
      setTimeout(() => router.push("/login"), 2000);
    } catch {
      setError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  if (setupComplete) {
    return (
      <>
      <PageGuide floating />
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-12">
            <CheckCircle className="h-16 w-16 text-success mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Setup Selesai</h2>
            <p className="text-text-secondary mb-6">Super Admin pertama telah dibuat. Anda akan diarahkan ke halaman login.</p>
          </CardContent>
        </Card>
      </div>
      </>
    );
  }

  return (
    <>
    <PageGuide floating />
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <AlertCircle className="h-12 w-12 text-warning mx-auto mb-4" />
          <CardTitle className="text-page-title">Setup Super Admin Pertama</CardTitle>
          <CardDescription>Masukkan kode setup dan data akun Super Admin</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="code">Kode Setup (INITIAL_ADMIN_CODE)</Label>
              <Input
                id="code"
                name="code"
                type="password"
                value={formData.code}
                onChange={handleChange}
                placeholder="Kode dari environment"
                disabled={loading}
              />
              {errors.code && <p className="text-sm text-danger">{errors.code}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="nama">Nama</Label>
              <Input
                id="nama"
                name="nama"
                value={formData.nama}
                onChange={handleChange}
                placeholder="Nama lengkap"
                disabled={loading}
              />
              {errors.nama && <p className="text-sm text-danger">{errors.nama}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="username"
                disabled={loading}
              />
              {errors.username && <p className="text-sm text-danger">{errors.username}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Password"
                disabled={loading}
              />
              {errors.password && <p className="text-sm text-danger">{errors.password}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Memproses..." : "Buat Super Admin"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
    </>
  );
}