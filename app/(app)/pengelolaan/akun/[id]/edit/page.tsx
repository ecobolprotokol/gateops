"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface EditAccountPageProps {
  params: Promise<{ id: string }>;
}

export default function EditAccountPage({ params }: EditAccountPageProps) {
  const { id } = useParams();
  const router = useRouter();
  const [formData, setFormData] = React.useState({
    nama: "",
    username: "",
    pangkat: "",
    jabatan: "",
  });
  const [accountRole, setAccountRole] = React.useState<"SUPER_ADMIN" | "KOMANDAN">("KOMANDAN");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [loadingData, setLoadingData] = React.useState(true);
  const [error, setError] = React.useState("");
  const [initialData, setInitialData] = React.useState<typeof formData | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();

    const loadAccount = async () => {
      setLoadingData(true);
      setError("");
      try {
        const res = await fetch(`/api/accounts/${id}`, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok || !data.account) {
          setError(data.error?.message || "Gagal memuat data akun");
          return;
        }

        const account = data.account;
        const nextFormData = {
          nama: account.nama || "",
          username: account.username || "",
          pangkat: account.pangkat || "",
          jabatan: account.jabatan || "",
        };
        setAccountRole(account.role);
        setFormData(nextFormData);
        setInitialData(nextFormData);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError("Gagal memuat data akun. Periksa koneksi lalu coba lagi.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingData(false);
      }
    };

    void loadAccount();
    return () => controller.abort();
  }, [id]);

  const validateField = (name: string, value: string) => {
    switch (name) {
      case "nama":
        if (!value) return "Nama wajib diisi";
        if (value.length < 3 || value.length > 100) return "Nama 3-100 karakter";
        return "";
      case "username":
        if (!value) return "Username wajib diisi";
        if (!/^[a-z][a-z0-9._]{2,31}$/.test(value)) return "Username tidak valid";
        return "";
      case "pangkat":
        if (accountRole === "KOMANDAN" && value.length > 100) return "Pangkat maksimal 100 karakter";
        return "";
      case "jabatan":
        if (accountRole === "KOMANDAN" && value.length > 100) return "Jabatan maksimal 100 karakter";
        return "";
      default:
        return "";
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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

    const hasChanges = initialData && Object.keys(formData).some(key => formData[key as keyof typeof formData] !== initialData[key as keyof typeof formData]);
    if (!initialData) {
      setError("Data akun belum berhasil dimuat.");
      return;
    }
    if (!hasChanges) {
      setError("Tidak ada perubahan");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/accounts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "Gagal mengubah akun");
        return;
      }

      router.push("/pengelolaan/akun");
      router.refresh();
    } catch {
      setError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">Ubah Akun</h1>
        <p className="text-text-secondary mt-1">Perbarui data akun</p>
      </div>

      <Card>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {loadingData && <p className="text-sm text-text-secondary" role="status">Memuat data akun...</p>}
            {error && (
              <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="nama">Nama</Label>
              <Input
                id="nama"
                name="nama"
                value={formData.nama}
                onChange={handleChange}
                placeholder="Nama lengkap"
                error={errors.nama}
                disabled={loading || loadingData}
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
                error={errors.username}
                disabled={loading}
              />
              {errors.username && <p className="text-sm text-danger">{errors.username}</p>}
            </div>

            {accountRole === "KOMANDAN" && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="pangkat">Pangkat</Label>
                  <Input
                    id="pangkat"
                    name="pangkat"
                    value={formData.pangkat}
                    onChange={handleChange}
                    placeholder="Pangkat"
                    error={errors.pangkat}
                    disabled={loading}
                  />
                  {errors.pangkat && <p className="text-sm text-danger">{errors.pangkat}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="jabatan">Jabatan</Label>
                  <Input
                    id="jabatan"
                    name="jabatan"
                    value={formData.jabatan}
                    onChange={handleChange}
                    placeholder="Jabatan"
                    error={errors.jabatan}
                    disabled={loading}
                  />
                  {errors.jabatan && <p className="text-sm text-danger">{errors.jabatan}</p>}
                </div>
              </>
            )}

            <div className="flex gap-2 pt-4">
              <Button type="submit" disabled={loading || loadingData || !initialData}>
                {loading ? "Menyimpan..." : "Simpan perubahan"}
              </Button>
              <Button type="button" variant="outline" disabled={loading} onClick={() => router.back()}>
                Batal
              </Button>
            </div>
          </form>
        </CardContent></Card>
    </div>
  );
}