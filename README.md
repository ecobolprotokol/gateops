# GATEOPS — Panduan Operasional Produksi

**Personnel Presence & Movement Monitoring System**

GATEOPS adalah aplikasi web untuk memantau kehadiran personel, mencatat transaksi keluar dan kembali melalui QR Code pada gate, menampilkan lokasi GPS terakhir personel yang sedang berada di luar, serta menyediakan riwayat dan laporan PDF.

## Layanan dan teknologi

- Next.js App Router, React 19, TypeScript strict; Node.js 22.
- PostgreSQL 15+ melalui Drizzle ORM.
- Password Argon2id; sesi berbasis cookie HttpOnly dan token hash di database.
- Zod, jsQR, qrcode, Leaflet/OpenStreetMap, dan @react-pdf/renderer.
- GitHub Actions, Vitest, dan Playwright browser smoke tests.
- Pipeline memakai pnpm 10 dengan lockfile format v9.

## Fitur operasional

| Area | Kapabilitas |
|---|---|
| Akses | Super Admin, Komandan, Personel, Persit |
| Personel | Pendaftaran, persetujuan, pengelolaan, impor CSV maksimal 500 baris |
| Gate | Pengelolaan gate dan QR Code |
| Kehadiran | Transaksi keluar/kembali melalui scan QR dan transaksi database atomik |
| GPS | Pengiriman lokasi saat DI LUAR; satu lokasi terbaru per personel |
| Riwayat | Riwayat aktivitas, filter, paginasi |
| Laporan | PDF maksimal 31 hari dan 5.000 baris |
| Keamanan | Otorisasi server, audit append-only, validasi input, response headers |

Status kehadiran hanya DI DALAM atau DI LUAR. GPS tidak menentukan status kehadiran.

## Prasyarat produksi

- Platform deployment yang mendukung Next.js dan Node.js 22.
- PostgreSQL 15+ dengan koneksi TLS.
- Repositori Git dan pipeline deployment.
- Domain HTTPS untuk penggunaan kamera dan GPS.
- Secret manager untuk seluruh nilai rahasia.

## Environment variables

| Variabel | Ketentuan |
|---|---|
| DATABASE_URL | Wajib; koneksi PostgreSQL |
| SESSION_SECRET | Wajib; secret acak minimal 32 karakter |
| INITIAL_ADMIN_CODE | Wajib untuk setup pertama; hapus setelah Super Admin pertama dibuat |
| CRON_SECRET | Wajib bila endpoint pembersihan sesi dijadwalkan |

Buat SESSION_SECRET dengan generator kriptografis, misalnya openssl rand -base64 32. Jangan menggunakan nilai contoh/CI di produksi. Jangan menyimpan file environment produksi di Git. SESSION_SECRET harus konsisten pada seluruh instance aplikasi.

## Deployment dan aktivasi

1. Buat project aplikasi dan hubungkan repositori.
2. Provision PostgreSQL dan simpan DATABASE_URL sebagai secret runtime.
3. Konfigurasi Node.js 22, SESSION_SECRET, dan INITIAL_ADMIN_CODE.
4. Install dependency dengan pnpm install --frozen-lockfile.
5. Jalankan build dengan pnpm build. Script ini menjalankan migrasi Drizzle lalu build Next.js.
6. Hubungkan domain HTTPS dan verifikasi database.
7. Pada instalasi baru, buka /setup dan buat Super Admin pertama.
8. Hapus INITIAL_ADMIN_CODE setelah setup berhasil.
9. Verifikasi login, akses role, gate/QR, transaksi keluar-kembali, GPS, riwayat, dan laporan.

Preview deployment harus menggunakan database terpisah dari produksi.

## Endpoint operasional

| Endpoint | Fungsi |
|---|---|
| GET /api/health | Memeriksa koneksi database; HTTP 200 jika query database berhasil |
| GET /api/setup | Memeriksa apakah Super Admin aktif tersedia |
| POST /api/setup | Membuat Super Admin pertama; tertutup setelah setup selesai |
| GET /api/cron/sessions | Menghapus sesi kedaluwarsa lebih dari tujuh hari; memerlukan Bearer CRON_SECRET |

Health endpoint hanya memeriksa konektivitas database, bukan seluruh alur bisnis.

## Keamanan dan data

- Gunakan HTTPS; batasi akses platform, database, dan secret berdasarkan kebutuhan tugas.
- Jangan mencatat password, token sesi/QR/pendaftaran, koordinat GPS, NRP, atau data pribadi.
- Seluruh respons API memakai Cache-Control: no-store.
- Header aktif: X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, X-Permitted-Cross-Domain-Policies; HSTS aktif pada production.
- Content Security Policy (CSP) belum dikonfigurasi dan bukan kontrol yang aktif.
- Login menerapkan rate limiting IP; role non-Super Admin dikunci 15 menit setelah lima kegagalan.
- Audit log dilindungi sebagai append-only.
- Perubahan skema hanya melalui migrasi Drizzle yang direview.

## Backup, pemulihan, dan pemantauan

Aktifkan backup otomatis dan point-in-time recovery sesuai kemampuan penyedia PostgreSQL. Tetapkan retensi sesuai kebijakan organisasi dan lakukan uji restore berkala. Lihat docs/production.md.

Pantau ketersediaan, p95/p99 latency, error rate, koneksi database, pool wait, lock wait, deadlock, query lambat, serta resource aplikasi/database. Jangan menyimpulkan kapasitas produksi hanya dari keberhasilan CI; lihat docs/performance-scalability.md.

## Quality assurance pipeline

GitHub Actions menjalankan instalasi dependency dengan lockfile, migrasi PostgreSQL, typecheck, lint, unit/integration tests Vitest, dan Playwright browser smoke tests setelah job validasi berhasil. Pipeline saat ini tidak menjalankan full E2E suite, production build, atau dependency vulnerability audit. Lulus pipeline tidak menggantikan gerbang rilis dan verifikasi operasional.

## Referensi

- Spesifikasi Produk: docs/PRD.md
- Panduan Operasi Produksi: docs/production.md
- Kapasitas dan Performa: docs/performance-scalability.md
- Standar Operasional: docs/AGENTS.md

Lisensi: Proprietary — penggunaan internal.
