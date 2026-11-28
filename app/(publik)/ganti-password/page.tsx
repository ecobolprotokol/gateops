"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function ChangePasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
          <Card className="w-full max-w-md">
            <CardContent className="space-y-4">
              <Skeleton className="mx-auto h-6 w-40" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      }
    >
      <ChangePasswordPageContent />
    </Suspense>
  );
}

function ChangePasswordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mustChange = searchParams.get("must") === "true";

  const [formData, setFormData] = React.useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const validateField = (name: string, value: string) => {
    switch (name) {
      case "currentPassword":
        if (!mustChange && !value) return "Password lama wajib diisi";
        return "";
      case "newPassword":
        if (!value) return "Password baru wajib diisi";
        if (value.length > 256) return "Password maksimal 256 karakter";
        if (!mustChange && value === formData.currentPassword) return "Password baru harus berbeda dari password lama";
        return "";
      case "confirmPassword":
        if (!value) return "Konfirmasi password wajib diisi";
        if (value !== formData.newPassword) return "Konfirmasi password tidak cocok";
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
      const endpoint = mustChange ? "/api/auth/force-change-password" : "/api/auth/change-password";
      const body = mustChange
        ? { newPassword: formData.newPassword, confirmPassword: formData.confirmPassword }
        : { currentPassword: formData.currentPassword, newPassword: formData.newPassword, confirmPassword: formData.confirmPassword };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "Ganti password gagal");
        return;
      }

      if (mustChange) {
        router.push("/beranda");
      } else {
        router.push("/pengaturan");
      }
      router.refresh();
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
          <CardTitle className="text-page-title">Ganti Password</CardTitle>
          <CardDescription>
            {mustChange ? "Masukkan password baru Anda" : "Masukkan password lama dan password baru"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
                {error}
              </div>
            )}

            {!mustChange && (
              <div className="space-y-1.5">
                <Label htmlFor="currentPassword">Password Lama</Label>
                <Input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  value={formData.currentPassword}
                  onChange={handleChange}
                  placeholder="Password lama"
                  error={errors.currentPassword}
                  disabled={loading}
                />
                {errors.currentPassword && <p className="text-sm text-danger">{errors.currentPassword}</p>}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="newPassword">Password Baru</Label>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                value={formData.newPassword}
                onChange={handleChange}
                placeholder="Password baru"
                error={errors.newPassword}
                disabled={loading}
              />
              {errors.newPassword && <p className="text-sm text-danger">{errors.newPassword}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Konfirmasi Password Baru</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Konfirmasi password baru"
                error={errors.confirmPassword}
                disabled={loading}
              />
              {errors.confirmPassword && <p className="text-sm text-danger">{errors.confirmPassword}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Memproses..." : "Simpan Password"}
            </Button>
          </form>
        </CardContent></Card>
    </div>
  );
}