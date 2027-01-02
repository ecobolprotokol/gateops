"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { registerPersonnelAction } from "@/app/actions/registration";
import { startRegistration, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { validateRegistrationTokenAction } from "@/app/actions/registration";

interface DaftarPageProps {
  params: Promise<{ token: string }>;
}

export default function DaftarPage({ params: _params }: DaftarPageProps) {
  const token = useParams<{ token: string }>().token;
  const router = useRouter();
  const [isValid, setIsValid] = React.useState<boolean | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [formLoading, setFormLoading] = React.useState(false);
  const [formData, setFormData] = React.useState({
    nrp: "",
    nama: "",
    pangkat: "",
    jabatan: "",

  });
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState("");
  const [submitSuccess, setSubmitSuccess] = React.useState(false);
  const [passkeyBusy, setPasskeyBusy] = React.useState(false);
  const [passkeyError, setPasskeyError] = React.useState("");
  const [pendingAccountId, setPendingAccountId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const checkToken = async () => {
      const result = await validateRegistrationTokenAction(token);
      setIsValid(result);
      setLoading(false);
    };
    checkToken();
  }, [token]);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.nrp.trim()) errors.nrp = "NRP wajib diisi";
    else if (!/^[0-9]{6,12}$/.test(formData.nrp)) errors.nrp = "NRP harus 6-12 digit angka";
    if (!formData.nama.trim()) errors.nama = "Nama wajib diisi";
    else if (formData.nama.length < 3) errors.nama = "Nama minimal 3 karakter";
    else if (formData.nama.length > 100) errors.nama = "Nama maksimal 100 karakter";
    if (!formData.pangkat.trim()) errors.pangkat = "Pangkat wajib diisi";
    else if (formData.pangkat.length > 100) errors.pangkat = "Pangkat maksimal 100 karakter";
    if (!formData.jabatan.trim()) errors.jabatan = "Jabatan wajib diisi";
    else if (formData.jabatan.length > 100) errors.jabatan = "Jabatan maksimal 100 karakter";


    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };



  const enrollPasskey = async (accountId: string, registrationToken: string) => {
    if (!browserSupportsWebAuthn()) throw new Error("Browser ini belum mendukung Passkey.");
    const post = async (body: object) => {
      const res = await fetch("/api/auth/passkey/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        cache: "no-store", body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Pendaftaran Passkey gagal.");
      return data;
    };
    const opts = await post({ action: "register-options", accountId, registrationToken });
    const response = await startRegistration({ optionsJSON: opts.options });
    const result = await post({ action: "register-verify", challengeId: opts.challengeId, response, accountId, registrationToken });
    if (result.verified !== true) throw new Error("Verifikasi Passkey gagal.");
  };

  const retryPasskey = async () => {
    if (!pendingAccountId) return;
    setPasskeyBusy(true);
    setPasskeyError("");
    try {
      await enrollPasskey(pendingAccountId, token);
      setSubmitSuccess(true);
    } catch (e) {
      setPasskeyError(e instanceof Error ? e.message : "Pendaftaran Passkey gagal. Coba lagi.");
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    if (!validateForm()) return;

    setFormLoading(true);
    try {
      const result = await registerPersonnelAction(token, {
        nrp: formData.nrp.trim(),
        nama: formData.nama.trim(),
        pangkat: formData.pangkat.trim(),
        jabatan: formData.jabatan.trim(),

      });

      if ("error" in result) {
        const errorMsg = String(result.error);
        if (errorMsg.includes("CONFLICT")) {
          if (errorMsg.includes("NRP")) setFormErrors({ nrp: "NRP sudah terdaftar" });

        } else {
          setSubmitError(errorMsg);
        }
      } else {
        const accountId = (result as { account?: { id: string } }).account?.id;
        if (!accountId) {
          setSubmitError("Pendaftaran berhasil tetapi akun tidak ditemukan. Hubungi admin.");
          return;
        }
        setPendingAccountId(accountId);
        setPasskeyBusy(true);
        setPasskeyError("");
        try {
          await enrollPasskey(accountId, token);
          setSubmitSuccess(true);
        } catch (e) {
          setPasskeyError(e instanceof Error ? e.message : "Pendaftaran Passkey gagal. Coba lagi.");
        } finally {
          setPasskeyBusy(false);
        }
      }
    } catch {
      setSubmitError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setFormLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md">
          <Card>
            <CardContent className="space-y-4 pt-6 pb-8 px-6">
              <Skeleton className="mx-auto h-6 w-40" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-32 mx-auto" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!isValid) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card>
            <CardContent className="pt-6 pb-8 px-6 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-danger/10 flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-danger" />
              </div>
              <h1 className="text-xl font-semibold text-text-primary mb-2">Tautan Tidak Valid</h1>
              <p className="text-text-secondary mb-6">Tautan pendaftaran ini tidak valid, sudah tidak berlaku, atau sudah dinonaktifkan.</p>
              <Button variant="outline" onClick={() => router.push("/login")}>
                Kembali ke Login
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card>
            <CardContent className="pt-6 pb-8 px-6 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
                <CheckCircle className="h-8 w-8 text-success" />
              </div>
              <h1 className="text-xl font-semibold text-text-primary mb-2">Pendaftaran Berhasil</h1>
              <p className="text-text-secondary mb-6">
                Akun Anda telah dibuat dan menunggu persetujuan Super Admin.
                Anda akan diberitahu setelah akun disetujui.
              </p>
              <Button onClick={() => router.push("/login")}>
                Ke Halaman Login
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="text-center">
            <CardTitle>Pendaftaran Personel</CardTitle>
            <CardDescription>Isi formulir berikut untuk mendaftar sebagai personel</CardDescription>
          </CardHeader>
          <CardContent>
            {submitError && (
              <div className="mb-4 p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="nrp">NRP *</Label>
                <Input
                  id="nrp"
                  value={formData.nrp}
                  onChange={e => setFormData(prev => ({ ...prev, nrp: e.target.value }))}
                  placeholder="Masukkan NRP (6-12 digit)"
                  error={formErrors.nrp}
                  disabled={formLoading}
                />
                {formErrors.nrp && <p className="text-sm text-danger">{formErrors.nrp}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="nama">Nama Lengkap *</Label>
                <Input
                  id="nama"
                  value={formData.nama}
                  onChange={e => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                  placeholder="Masukkan nama lengkap"
                  error={formErrors.nama}
                  disabled={formLoading}
                />
                {formErrors.nama && <p className="text-sm text-danger">{formErrors.nama}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pangkat">Pangkat *</Label>
                <Input
                  id="pangkat"
                  value={formData.pangkat}
                  onChange={e => setFormData(prev => ({ ...prev, pangkat: e.target.value }))}
                  placeholder="Masukkan pangkat"
                  error={formErrors.pangkat}
                  disabled={formLoading}
                />
                {formErrors.pangkat && <p className="text-sm text-danger">{formErrors.pangkat}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="jabatan">Jabatan *</Label>
                <Input
                  id="jabatan"
                  value={formData.jabatan}
                  onChange={e => setFormData(prev => ({ ...prev, jabatan: e.target.value }))}
                  placeholder="Masukkan jabatan"
                  error={formErrors.jabatan}
                  disabled={formLoading}
                />
                {formErrors.jabatan && <p className="text-sm text-danger">{formErrors.jabatan}</p>}
              </div>


              {passkeyError && (
                <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
                  {passkeyError}
                  {pendingAccountId && (
                    <div className="mt-2">
                      <Button type="button" size="sm" disabled={passkeyBusy} onClick={retryPasskey}>
                        {passkeyBusy ? "Mendaftarkan..." : "Coba lagi daftar Passkey"}
                      </Button>
                    </div>
                  )}
                </div>
              )}
              {passkeyBusy && (
                <div className="p-3 rounded-[8px] bg-accent/10 text-accent text-sm" role="status">
                  Mendaftarkan Passkey... Ikuti petunjuk di perangkat Anda.
                </div>
              )}

              <Button type="submit" className="w-full" disabled={formLoading || passkeyBusy}>
                {formLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Daftar"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-label-sm text-text-secondary">
                Sudah punya akun?{" "}
                <a href="/login" className="text-accent hover:underline">Login di sini</a>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}