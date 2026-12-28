"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { createAccountActionDirect } from "@/app/actions/account";

export default function CreateAccountPage() {
  const router = useRouter();
  const [formData, setFormData] = React.useState({
    nama: "",
    username: "",
    password: "",
    role: "KOMANDAN" as "SUPER_ADMIN" | "KOMANDAN",
    nrp: "",
    pangkat: "",
    jabatan: "",
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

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
      case "password":
        if (!value) return "Password wajib diisi";
        if (value.length > 256) return "Password maksimal 256 karakter";
        return "";
      case "nrp":
        if (formData.role === "KOMANDAN") {
          if (!value) return "NRP wajib diisi untuk Komandan";
          if (!/^[0-9]{6,12}$/.test(value)) return "NRP 6-12 digit angka";
        }
        return "";
      case "pangkat":
        if (formData.role === "KOMANDAN" && !value.trim()) return "Pangkat wajib diisi untuk Komandan";
        if (formData.role === "KOMANDAN" && value.length > 100) return "Pangkat maksimal 100 karakter";
        return "";
      case "jabatan":
        if (formData.role === "KOMANDAN" && !value.trim()) return "Jabatan wajib diisi untuk Komandan";
        if (formData.role === "KOMANDAN" && value.length > 100) return "Jabatan maksimal 100 karakter";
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

    setLoading(true);
    try {
      const res = await createAccountActionDirect({
        nama: formData.nama,
        username: formData.username,
        password: formData.password,
        role: formData.role,
        nrp: formData.nrp || undefined,
        pangkat: formData.pangkat || undefined,
        jabatan: formData.jabatan || undefined,
      });

      if (res.error) {
        setError(res.error);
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
        <h1 className="text-page-title font-semibold tracking-tight">Tambah Akun</h1>
        <p className="text-text-secondary mt-1">Buat akun Super Admin atau Komandan baru</p>
      </div>

      <Card>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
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
                error={errors.username}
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
                error={errors.password}
                disabled={loading}
              />
              {errors.password && <p className="text-sm text-danger">{errors.password}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="role">Role</Label>
              <Select value={formData.role} onValueChange={value => {
                const nextRole = value as "SUPER_ADMIN" | "KOMANDAN";
                setFormData(prev => ({ ...prev, role: nextRole }));
                setErrors(prev => ({ ...prev, nrp: "", pangkat: "", jabatan: "" }));
              }} disabled={loading}>
                <SelectTrigger id="role" aria-label="Role akun">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                  <SelectItem value="KOMANDAN">Komandan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.role === "KOMANDAN" && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="nrp">NRP</Label>
                  <Input
                    id="nrp"
                    name="nrp"
                    value={formData.nrp}
                    onChange={handleChange}
                    placeholder="6-12 digit angka"
                    error={errors.nrp}
                    disabled={loading}
                  />
                  {errors.nrp && <p className="text-sm text-danger">{errors.nrp}</p>}
                </div>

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
              <Button type="submit" disabled={loading}>
                {loading ? "Menyimpan..." : "Buat akun"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Batal
              </Button>
            </div>
          </form>
        </CardContent></Card>
    </div>
  );
}