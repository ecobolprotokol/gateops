"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Download, Loader2 } from "lucide-react";
import { Document, Page, Text, View, StyleSheet, Font, pdf } from "@react-pdf/renderer";
import { formatDateTime, formatDuration } from "@/lib/format";
import { getGateListAction } from "@/app/actions/gate";

Font.register({
  family: "Inter",
  fonts: [
    { src: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff2", fontWeight: 400 },
    { src: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff2", fontWeight: 500 },
    { src: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff2", fontWeight: 600 },
  ],
});

const styles = StyleSheet.create({
  page: { padding: 30, fontFamily: "Inter", fontSize: 9 },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20, borderBottomWidth: 1, borderBottomColor: "#e0e0e0", paddingBottom: 10 },
  title: { fontSize: 18, fontWeight: "bold", color: "#1D1D1F" },
  subtitle: { fontSize: 10, color: "#6E6E73", marginTop: 2 },
  meta: { fontSize: 8, color: "#86868B", marginTop: 4 },
  tableHeader: { flexDirection: "row", backgroundColor: "#F5F5F7", padding: 6, borderBottomWidth: 1, borderBottomColor: "#d0d0d0" },
  tableRow: { flexDirection: "row", padding: 5, borderBottomWidth: 0.5, borderBottomColor: "#f0f0f0" },
  col1: { width: "12%", fontWeight: "500" },
  col2: { width: "10%" },
  col3: { width: "10%" },
  col4: { width: "10%" },
  col5: { width: "10%" },
  col6: { width: "20%" },
  col7: { width: "10%" },
  col8: { width: "18%" },
  cell: { fontSize: 7 },
  badgeAktif: { backgroundColor: "#FFCC00", color: "#1D1D1F", padding: 1, borderRadius: 2, fontSize: 6, textAlign: "center" },
  badgeSelesai: { backgroundColor: "#E8E8ED", color: "#1D1D1F", padding: 1, borderRadius: 2, fontSize: 6, textAlign: "center" },
  footer: { marginTop: 20, textAlign: "center", fontSize: 7, color: "#86868B" },
});

interface ReportData {
  data: Array<{
    id: string;
    personnel: { nama: string; nrp: string; pangkat: string; jabatan: string };
    exitGate: { name: string };
    returnGate?: { name: string };
    exitAt: string;
    returnAt?: string;
    tujuan: string;
    keperluan: string;
    durationSeconds?: number;
    status: "AKTIF" | "SELESAI";
  }>;
  stats: { total: number; diDalam: number; diLuar: number; pendingApproval: number };
  period: { dateFrom: string; dateTo: string };
  generatedAt: string;
  generatedBy: { nama: string; role: string };
}

const ReportDocument = ({ data }: { data: ReportData }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Laporan Aktivitas GATEOPS</Text>
          <Text style={styles.subtitle}>Periode: {new Date(data.period.dateFrom).toLocaleDateString("id-ID")} - {new Date(data.period.dateTo).toLocaleDateString("id-ID")}</Text>
        </View>
        <View style={{ textAlign: "right" }}>
          <Text style={styles.meta}>Dibuat: {new Date(data.generatedAt).toLocaleString("id-ID")}</Text>
          <Text style={styles.meta}>Oleh: {data.generatedBy.nama} ({data.generatedBy.role})</Text>
        </View>
      </View>

      <View style={styles.tableHeader}>
        <Text style={[styles.cell, styles.col1]}>Personel</Text>
        <Text style={[styles.cell, styles.col2]}>NRP</Text>
        <Text style={[styles.cell, styles.col3]}>Gate Keluar</Text>
        <Text style={[styles.cell, styles.col4]}>Gate Kembali</Text>
        <Text style={[styles.cell, styles.col5]}>Waktu Keluar</Text>
        <Text style={[styles.cell, styles.col6]}>Tujuan / Keperluan</Text>
        <Text style={[styles.cell, styles.col7]}>Durasi</Text>
        <Text style={[styles.cell, styles.col8]}>Status</Text>
      </View>

      {data.data.map((activity, idx) => (
        <View key={idx} style={styles.tableRow}>
          <Text style={[styles.cell, styles.col1]}>{activity.personnel.nama}</Text>
          <Text style={[styles.cell, styles.col2]}>{activity.personnel.nrp || "-"}</Text>
          <Text style={[styles.cell, styles.col3]}>{activity.exitGate.name}</Text>
          <Text style={[styles.cell, styles.col4]}>{activity.returnGate?.name || "-"}</Text>
          <Text style={[styles.cell, styles.col5]}>{formatDateTime(activity.exitAt)}</Text>
          <Text style={[styles.cell, styles.col6]}>{activity.tujuan} / {activity.keperluan}</Text>
          <Text style={[styles.cell, styles.col7]}>{activity.durationSeconds ? formatDuration(activity.durationSeconds) : "-"}</Text>
          <Text style={[styles.cell, styles.col8, activity.status === "AKTIF" ? styles.badgeAktif : styles.badgeSelesai]}>
            {activity.status}
          </Text>
        </View>
      ))}

      <View style={styles.footer}>
        <Text>Total {data.data.length} aktivitas</Text>
      </View>
    </Page>
  </Document>
);

export default function ReportPage() {
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [name, setName] = React.useState("");
  const [nrp, setNrp] = React.useState("");
  const [gateId, setGateId] = React.useState("");
  const [tujuan, setTujuan] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [gates, setGates] = React.useState<Array<{id: string, name: string}>>([]);

  React.useEffect(() => {
    getGateListAction({ status: "ALL", pageSize: 1000 })
      .then(data => {
        const hasError = data && typeof data === 'object' && 'error' in data;
        if (!hasError && data && data.data) {
          setGates(data.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async () => {
    if (!dateFrom || !dateTo) {
      setError("Tanggal mulai dan akhir wajib diisi");
      return;
    }

    const from = new Date(`${dateFrom}T00:00:00`);
    const to = new Date(`${dateTo}T00:00:00`);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      setError("Format tanggal tidak valid");
      return;
    }
    if (to.getTime() < from.getTime()) {
      setError("Tanggal akhir tidak boleh sebelum tanggal mulai");
      return;
    }
    const diffDays = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 31) {
      setError("Periode maksimal 31 hari");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        dateFrom,
        dateTo,
        ...(name && { name }),
        ...(nrp && { nrp }),
        ...(gateId && { gateId }),
        ...(tujuan && { tujuan }),
        ...(status !== "ALL" && { status }),
      });

      const res = await fetch(`/api/activities/report?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "Gagal membuat laporan");
        return;
      }

      // Generate PDF using @react-pdf/renderer
      const blob = await pdf(<ReportDocument data={data} />).toBlob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `GATEOPS_Laporan_${dateFrom}_${dateTo}.pdf`;
      link.click();
    } catch {
      setError("Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-page-title font-semibold tracking-tight">Laporan PDF</h1>
        <p className="text-text-secondary mt-1">Buat laporan aktivitas dalam format PDF</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Parameter Laporan</CardTitle>
          <CardDescription>Maksimal periode 31 hari dan 5.000 baris data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 rounded-[8px] bg-danger/10 text-danger text-sm" role="alert">
              {error}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="dateFrom">Tanggal Mulai *</Label>
              <Input id="dateFrom" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dateTo">Tanggal Akhir *</Label>
              <Input id="dateTo" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">Nama</Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Filter nama" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nrp">NRP</Label>
              <Input id="nrp" value={nrp} onChange={e => setNrp(e.target.value)} placeholder="Filter NRP" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gateId">Gate</Label>
              <Select value={gateId} onValueChange={value => setGateId(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua Gate" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Semua Gate</SelectItem>
                  {gates.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tujuan">Tujuan</Label>
              <Input id="tujuan" value={tujuan} onChange={e => setTujuan(e.target.value)} placeholder="Filter tujuan" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={value => setStatus(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua</SelectItem>
                  <SelectItem value="AKTIF">AKTIF</SelectItem>
                  <SelectItem value="SELESAI">SELESAI</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={handleGenerate} disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Membuat Laporan...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Buat Laporan PDF
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}