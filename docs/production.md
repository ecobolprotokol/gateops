# Production Operations

Dokumen ini berisi panduan operasi production untuk GATEOPS, terpisah dari PRD produk.

## Backup & Pemulihan

### Backup Otomatis
- **Frekuensi**: Harian (via Vercel Postgres / Neon)
- **Retensi**: Minimal 7 hari point-in-time recovery
- **Verifikasi**: Test restore dilakukan minimal sekali sebelum rilis pertama

### Pemulihan
1. Gunakan fitur restore dari penyedia database (Neon/Vercel Postgres)
2. Pilih titik waktu recovery (PITR)
3. Verifikasi integritas data setelah restore

## Checklist Rilis

### Pre-deployment
- [ ] Semua test lulus di CI (lint, typecheck, unit, integration, E2E, build)
- [ ] Dependency audit clean (no high/critical vulnerabilities)
- [ ] Migrasi database sudah digenerate dan direview
- [ ] Environment variables sudah dikonfigurasi di Vercel
- [ ] `SESSION_SECRET` dan `INITIAL_ADMIN_CODE` sudah di-set

### Deployment
- [ ] Merge ke `main` branch
- [ ] Vercel build berhasil
- [ ] Migrasi database berjalan otomatis saat build
- [ ] Health check `/api/health` return 200 OK

### Post-deployment
- [ ] Akses `/setup` dan buat Super Admin pertama (hanya deployment baru)
- [ ] Verifikasi login Super Admin
- [ ] Test membuat gate dan QR code
- [ ] Test pendaftaran personel via link
- [ ] Test scan QR keluar/masuk
- [ ] Test GPS tracking
- [ ] Test generate laporan PDF

## Monitoring

### Health Check
- Endpoint: `GET /api/health`
- Expected: `{ "status": "ok" }`
- Interval: Setiap 5 menit via Vercel atau external monitor

### Logs
- Structured JSON logs di Vercel Logs
- Fields: `requestId`, `endpoint`, `role`, `duration`
- No sensitive data (password, tokens, coordinates, NRP, nama)

### Metrics
- Response time (p95) per operasi
- Error rate per endpoint
- Active sessions count
- GPS reports per minute

## Skalabilitas

### Kapasitas Desain
- 2.000 akun personel
- 100 gate
- 500 personel DI LUAR bersamaan
- 150 pengguna dashboard bersamaan
- ~4 GPS reports/detik (500 personel × 2 menit interval)

### Target Response Time (p95)
- Login: ≤ 1.5s
- Dashboard load: ≤ 1.5s
- Scan transaction: ≤ 1.5s
- GPS report: ≤ 500ms
- History with filters: ≤ 1.5s
- PDF generation (5000 rows): ≤ 10s (browser)

## Rollback

### Application
- Instant Rollback di Vercel ke deployment sebelumnya

### Database
- Tidak ada rollback migrasi (forward-only)
- Pemulihan data via database provider restore
- Expand-contract pattern memastikan backward compatibility

## Keamanan

### Headers (sudah dikonfigurasi di next.config.ts)
- Content-Security-Policy
- Strict-Transport-Security
- X-Content-Type-Options
- X-Frame-Options
- Referrer-Policy
- Permissions-Policy

### Rate Limiting
- Login: 20 attempts per 10 menit per IP
- Setup: Same as login

### Session Cleanup
- Vercel Cron Job harian ke `/api/cron/sessions`
- Menghapus session expired > 7 hari
- Memerlukan `CRON_SECRET` di Authorization header

## Troubleshooting

### Build Gagal
1. Cek logs di Vercel
2. Pastikan `DATABASE_URL` valid
3. Pastikan migrasi tidak konflik

### Migrasi Gagal
1. Jangan jalankan migrasi manual di production
2. Gunakan expand-contract pattern
3. Rollback aplikasi, perbaiki migrasi, deploy ulang

### GPS Tidak Update
1. Cek browser permission (geolocation)
2. Cek tab aktif (browser throttle background tabs)
3. Cek network connectivity

### QR Scan Gagal
1. Pastikan kamera permission granted
2. Pastikan QR code valid dan gate AKTIF
3. Cek lighting dan jarak scan

## Kontak Darurat

- Vercel Support: via dashboard
- Database Provider: Neon/Vercel Postgres support
- Application Logs: Vercel Function Logs