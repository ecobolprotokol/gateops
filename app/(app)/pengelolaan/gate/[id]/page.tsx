"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { GateQrCode } from "@/components/gate/qr-code-download";
import { getGateByIdAction, updateGateAction, regenerateQrAction } from "@/app/actions/gate";

interface GateDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function GateDetailPage({ params }: GateDetailPageProps) {
  const { id } = useParams();
  const router = useRouter();
  const [gate, setGate] = React.useState<any>(null);
  const [formData, setFormData] = React.useState({
    name: "",
    location: "",
    status: "AKTIF" as "AKTIF" | "NONAKTIF",
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [qrToken, setQrToken] = React.useState<string | null>(null);
  const [showRegenerateConfirm, setShowRegenerateConfirm] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    getGateByIdAction(String(id))
      .then(result => {
        if (!active) return;
        if (result && typeof result === "object" && "error" in result) {
          setError(String(result.error));
          return;
        }
        if (!result) {
          setError("Gate tidak ditemukan.");
          return;
        }
        setGate(result);
        setFormData({ name: result.name, location: result.location, status: result.status });
      })
      .catch(() => {
        if (active) setError("Gagal memuat data gate.");
      });
    return () => { active = false; };
  }, [id]);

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

  const handleUpdate = async (e: React.FormEvent) => {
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
      const payload = new FormData();
      payload.set("name", formData.name);
      payload.set("location", formData.location);
      payload.set("status", formData.status);
      const result = await updateGateAction(String(id), payload);
      if (result && "error" in result) {
        setError(String(result.error));
        return;
      }
      setGate((prev: any) => prev ? { ...prev, ...formData } : null);
    } catch {
      setError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateQr = async () => {
    setError("");
    setQrToken(null);
    setShowRegenerateConfirm(false);
    setLoading(true);

    try {
      const result = await regenerateQrAction(String(id));
      if (result && "error" in result) {
        setError(String(result.error));
        return;
      }
      setQrToken(result.qrToken);
      setGate((prev: any) => prev ? { ...prev, qrRegeneratedAt: new Date().toISOString() } : null);
    } catch {
      setError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  if (!gate) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Detail Gate</h1>
          <p className="mt-1 text-text-secondary">Kelola data gate dan QR Code</p>
        </div>
        <Card>
          <CardContent className="space-y-4">
            {error ? (
              <div className="rounded-lg bg-danger/10 p-3 text-sm text-danger" role="alert">{error}</div>
            ) : (
              <>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-40" />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Detail Gate</h1>
          <p className="text-text-secondary mt-1">Kelola data gate dan QR Code</p>
        </div>
        <Button variant="outline" onClick={() => router.back()}>Kembali</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Data Gate</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdate} className="space-y-4">
            {error && (
              <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="name">Nama Gate</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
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
                error={errors.location}
                disabled={loading}
              />
              {errors.location && <p className="text-sm text-danger">{errors.location}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={value => setFormData(prev => ({ ...prev, status: value as "AKTIF" | "NONAKTIF" }))} disabled={loading}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AKTIF">AKTIF</SelectItem>
                  <SelectItem value="NONAKTIF">NONAKTIF</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 pt-4 border-t border-border">
              <Button type="submit" disabled={loading}>
                {loading ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </div>
          </form>
        </CardContent></Card>
        <Card>

        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>QR Code</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setShowRegenerateConfirm(true)} disabled={loading}>
            Regenerasi QR
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {qrToken && (
            <div className="p-4 rounded-[10px] bg-accent/5 border border-accent/20 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-accent">QR Code Baru Dibuat</h3>
                <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(qrToken)}>
                  Salin Token
                </Button>
              </div>
              <div className="flex justify-center">
                <GateQrCode value={qrToken} fileName={gate.name || "gate"} />
              </div>
              <p className="text-sm text-text-secondary font-mono break-all text-center">{qrToken}</p>
              <p className="text-sm text-warning text-center">Token ini hanya ditampilkan sekali. Simpan dengan aman.</p>
            </div>
          )}

          {!qrToken && (
            <p className="text-sm text-text-secondary text-center">
              Token QR lama tidak dapat ditampilkan kembali. Pilih <strong>Regenerasi QR</strong> untuk membuat QR baru, lalu unduh file PNG atau SVG. QR lama akan langsung tidak berlaku.
            </p>
          )}
          <p className="text-label-sm text-text-secondary text-center">Regenerasi terakhir: {new Date(gate.qrRegeneratedAt).toLocaleString("id-ID")}</p>
        </CardContent></Card>

      <Dialog open={showRegenerateConfirm} onOpenChange={setShowRegenerateConfirm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Konfirmasi Regenerasi QR</DialogTitle>
            <DialogDescription>QR lama akan langsung tidak berlaku. Cetak ulang QR baru sebelum melanjutkan.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRegenerateConfirm(false)}>Batal</Button>
            <Button variant="destructive" onClick={handleRegenerateQr} disabled={loading}>
              {loading ? "Memproses..." : "Regenerasi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}