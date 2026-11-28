"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Download } from "lucide-react";

export default function ImportPersonnelPage() {
  const router = useRouter();
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<{ valid: number; invalid: Array<{ row: number; reason: string; data: any }> } | null>(null);
  const [importing, setImporting] = React.useState(false);
  const [result, setResult] = React.useState<{ success: number; skipped: Array<{ row: number; reason: string; data: any }> } | null>(null);
  const [error, setError] = React.useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      setPreview(null);
      setResult(null);
      setError("");
    }
  };

  const handlePreview = async () => {
    if (!file) return;
    setError("");

    try {
      const text = await file.text();
      const lines = text.trim().split("\n");

      if (lines.length < 2) {
        setError("File CSV kosong atau hanya header");
        return;
      }

      if (lines.length > 501) {
        setError("Berkas melebihi 500 baris data");
        return;
      }

      const header = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/\s+/g, ""));
      const requiredColumns = ["nrp", "nama", "pangkat", "jabatan", "username", "password"];

      for (const col of requiredColumns) {
        if (!header.includes(col)) {
          setError(`Kolom wajib '${col}' tidak ditemukan`);
          return;
        }
      }

      const invalid: Array<{ row: number; reason: string; data: any }> = [];
      let valid = 0;

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",");
        if (values.length !== header.length) {
          invalid.push({ row: i + 1, reason: "Jumlah kolom tidak sesuai header", data: {} });
          continue;
        }

        const row: Record<string, string> = {};
        header.forEach((h, idx) => {
          row[h] = values[idx]?.trim() || "";
        });

        let reason = "";
        if (!row.nrp) reason = "NRP kosong";
        else if (!/^[0-9]{6,12}$/.test(row.nrp)) reason = "NRP harus 6-12 digit angka";
        else if (!row.nama) reason = "Nama kosong";
        else if (row.nama.length < 3 || row.nama.length > 100) reason = "Nama 3-100 karakter";
        else if (row.pangkat.length > 100) reason = "Pangkat maksimal 100 karakter";
        else if (row.jabatan.length > 100) reason = "Jabatan maksimal 100 karakter";
        else if (!row.username) reason = "Username kosong";
        else if (!/^[a-z][a-z0-9._]{2,31}$/.test(row.username)) reason = "Username tidak valid";
        else if (!row.password) reason = "Password kosong";
        else if (row.password.length > 256) reason = "Password maksimal 256 karakter";

        if (reason) {
          invalid.push({ row: i + 1, reason, data: row });
        } else {
          valid++;
        }
      }

      setPreview({ valid, invalid });
    } catch {
      setError("Gagal membaca file CSV");
    }
  };

  const handleImport = async () => {
    if (!file || !preview) return;
    setImporting(true);
    setError("");

    try {
      const text = await file.text();
      const lines = text.trim().split("\n");
      const header = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/\s+/g, ""));

      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",");
        if (values.length !== header.length) continue;

        const row: Record<string, string> = {};
        header.forEach((h, idx) => {
          row[h] = values[idx]?.trim() || "";
        });

        rows.push({
          nrp: row.nrp,
          nama: row.nama,
          pangkat: row.pangkat,
          jabatan: row.jabatan,
          username: row.username,
          password: row.password,
        });
      }

      const res = await fetch("/api/personnel/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rows),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "Gagal impor");
        return;
      }

      setResult(data);
    } catch {
      setError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const csv = "nrp,nama,pangkat,jabatan,username,password\n123456,John Doe,Letnan Dua,Komandan,personel1,password123";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "contoh_import_personel.csv";
    link.click();
  };

  const downloadResult = () => {
    if (!result) return;
    const headers = "nrp,nama,pangkat,jabatan,username,password,alasan\n";
    const rows = result.skipped.map(s => `${s.data.nrp},${s.data.nama},${s.data.pangkat},${s.data.jabatan},${s.data.username},${s.data.password},${s.reason}`).join("\n");
    const csv = headers + rows;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "hasil_import_personel.csv";
    link.click();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">Impor Personel dari CSV</h1>
        <p className="text-text-secondary mt-1">Impor massal data personel</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Unggah File CSV</CardTitle>
          <CardDescription>
            Format: nrp,nama,pangkat,jabatan,username,password. Maksimal 500 baris.
            <Button variant="ghost" size="sm" className="ml-2 h-auto p-0 text-text-secondary hover:text-accent" onClick={downloadTemplate}>
              <Download className="h-4 w-4 inline mr-1" /> Unduh Contoh
            </Button>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="csv-file">File CSV</Label>
            <Input id="csv-file" type="file" accept=".csv" onChange={handleFileChange} />
            <p className="text-label-sm text-warning">Berkas berisi password dalam teks biasa. Simpan dengan aman dan hapus setelah impor.</p>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePreview} disabled={!file || importing}>
              Pratinjau
            </Button>
            <Button onClick={handleImport} disabled={!preview || preview.valid === 0 || importing}>
              {importing ? "Mengimpor..." : "Impor personel"}
            </Button>
          </div>

          {error && (
            <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
              {error}
            </div>
          )}

          {preview && (
            <div className="space-y-3 p-4 rounded-[10px] bg-background/50">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Ringkasan Pratinjau</h4>
                <Badge variant="success">Siap diimpor: {preview.valid}</Badge>
              </div>
              {preview.invalid.length > 0 && (
                <Badge variant="warning">Dilewati: {preview.invalid.length}</Badge>
              )}
              {preview.invalid.length > 0 && (
                <div className="max-h-64 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Baris</TableHead>
                        <TableHead>Alasan</TableHead>
                        <TableHead>NRP</TableHead>
                        <TableHead>Username</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.invalid.slice(0, 20).map((item, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{item.row}</TableCell>
                          <TableCell className="text-danger">{item.reason}</TableCell>
                          <TableCell>{item.data.nrp}</TableCell>
                          <TableCell>{item.data.username}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}

          {result && (
            <div className="space-y-3 p-4 rounded-[10px] bg-background/50">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Hasil Impor</h4>
                <Badge variant="success">Berhasil: {result.success}</Badge>
              </div>
              {result.skipped.length > 0 && (
                <Badge variant="warning">Dilewati: {result.skipped.length}</Badge>
              )}
              {result.skipped.length > 0 && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={downloadResult}>
                    Unduh Detail Dilewati
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent></Card>
    </div>
  );
}