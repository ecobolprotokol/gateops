"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { createGateActionDirect } from "@/app/actions/gate";
import { GateQrCode } from "@/components/gate/qr-code-download";

export default function CreateGatePage() {
  const router = useRouter();
  const [formData, setFormData] = React.useState({
    name: "",
    location: "",
    status: "AKTIF" as "AKTIF" | "NONAKTIF",
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [qrToken, setQrToken] = React.useState<string | null>(null);
  const [copyMessage, setCopyMessage] = React.useState("");

  const validateField = (name: string, value: string) => {
    switch (name) {
      case "name":
        if (!value) return "Nama wajib diisi";
        if (value.length < 3 || value.length > 100) return "Nama 3-100 karakter";
        return "";
      case "location":
        if (!value) return "Lokasi wajib diisi";
        if (value.length > 200) return "Lokasi maksimal 200 karakter";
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
    setQrToken(null);
    setCopyMessage("");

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
      const res = await createGateActionDirect({
        name: formData.name,
        location: formData.location,
        status: formData.status,
      });

      if (res && typeof res === 'object' && 'error' in res) {
        setError(res.error);
        return;
      }

      setQrToken(res.qrToken || null);
    } catch {
      setError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">Tambah Gate</h1>
        <p className="text-text-secondary mt-1">Buat gate baru dengan QR Code</p>
      </div>

      <Card>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
                {error}
              </div>
            )}

            {qrToken && (
              <div className="p-4 rounded-[10px] bg-accent/5 border border-accent/20 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-accent">QR Code Berhasil Dibuat</h3>
                  <Button type="button" variant="outline" size="sm" onClick={async () => {
                    try {
                      if (!navigator.clipboard?.writeText) {
                        setCopyMessage("Clipboard tidak tersedia. Silakan salin token secara manual.");
                        return;
                      }
                      await navigator.clipboard.writeText(qrToken);
                      setCopyMessage("Token berhasil disalin.");
                    } catch {
                      setCopyMessage("Gagal menyalin token. Silakan salin secara manual.");
                    }
                  }}>
                    Salin Token
                  </Button>
                </div>
                <div className="flex justify-center rounded-lg bg-white p-4">
                  <GateQrCode value={qrToken} fileName={formData.name || "gate"} />
                </div>
                {copyMessage && <p className="text-xs text-text-secondary" role="status">{copyMessage}</p>}
                <p className="text-sm text-text-secondary font-mono break-all text-center">{qrToken}</p>
                <p className="text-sm text-warning">QR/token ini hanya ditampilkan sekali. Unduh atau cetak/simpan sebelum meninggalkan halaman.</p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="name">Nama Gate</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Nama gate"
                error={errors.name}
                disabled={loading}
              />
              {errors.name && <p className="text-sm text-danger">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="location">Lokasi</Label>
              <Input
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Lokasi gate"
                error={errors.location}
                disabled={loading}
              />
              {errors.location && <p className="text-sm text-danger">{errors.location}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={value => setFormData(prev => ({ ...prev, status: value as "AKTIF" | "NONAKTIF" }))} disabled={loading}>
                <SelectTrigger id="status" aria-label="Status gate">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AKTIF">AKTIF</SelectItem>
                  <SelectItem value="NONAKTIF">NONAKTIF</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="submit" disabled={loading}>
                {loading ? "Menyimpan..." : "Buat Gate"}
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