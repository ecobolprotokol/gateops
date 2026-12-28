# Production Operations

Panduan operasi production GATEOPS.

## Backup & Pemulihan

### Backup Otomatis
- Frekuensi dan retensi mengikuti paket serta konfigurasi penyedia database (Neon/Vercel Postgres).
- Aktifkan point-in-time recovery bila tersedia.
- Lakukan uji pemulihan sebelum rilis pertama dan secara berkala.

### Pemulihan
1. Gunakan fitur restore penyedia database.
2. Pilih titik waktu recovery yang sesuai.
3. Verifikasi integritas data dan alur aplikasi setelah restore.

## Checklist Rilis

### Pre-deployment
- [ ] CI lulus: lint, typecheck, unit, integration, dan build.
- [ ] Dependency audit tidak memiliki kerentanan high/critical yang belum dimitigasi.
- [ ] Migrasi database telah direview.
- [ ] Environment variables telah dikonfigurasi di platform deployment.
- [ ] `DATABASE_URL`, `SESSION_SECRET`, dan `INITIAL_ADMIN_CODE` tersedia dan bernilai kuat.
- [ ] `CRON_SECRET` tersedia bila cron cleanup diaktifkan.

### Deployment
- [ ] Deploy melalui pipeline yang disetujui.
- [ ] Build production berhasil.
- [ ] Migrasi database dijalankan melalui langkah deployment yang eksplisit dan terkontrol.
- [ ] `GET /api/health` mengembalikan HTTP 200.

### Post-deployment
- [ ] Buat Super Admin pertama hanya pada instalasi baru.
- [ ] Verifikasi login dan penggantian password awal.
- [ ] Uji pembuatan gate/QR, registrasi personel, scan keluar/masuk, GPS, dan laporan.

## Monitoring

Pantau p95 latency, error rate per endpoint, jumlah sesi aktif, volume laporan GPS, koneksi database, dan kegagalan migrasi. Jangan mencatat password, session/QR/registration token, koordinat GPS, NRP, atau data pribadi dalam log aplikasi.

## Skalabilitas

Angka kapasitas dan target latency harus divalidasi melalui load test pada konfigurasi database dan deployment yang sebenarnya; angka desain bukan jaminan kapasitas.

## Rollback

### Application
Gunakan rollback deployment platform setelah memastikan kompatibilitas dengan skema database aktif.

### Database
Migrasi bersifat forward-only. Utamakan pola expand-contract dan pemulihan backup/PITR untuk insiden data.

## Keamanan

### Response headers
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` membatasi kamera dan geolocation ke origin sendiri.
- `Strict-Transport-Security` aktif pada production.
- Seluruh endpoint `/api/*` mengirim `Cache-Control: no-store` karena respons dapat memuat data akun, aktivitas, dan lokasi.

Content Security Policy belum dipaksakan. Kebijakan CSP yang memblokir inline script harus diterapkan bersama strategi nonce/hash yang kompatibel dengan Next.js, lalu diuji pada seluruh halaman dan integrasi peta.

### Rate limiting
- Login menggunakan batas 5 percobaan per 15 menit per alamat IP ketika alamat IP tersedia.
- Pastikan reverse proxy tepercaya mengisi `x-real-ip`; jangan mempercayai header forwarding yang dapat dikirim langsung oleh klien.
- Endpoint setup tidak menggunakan limiter IP yang sama saat ini; lindungi akses setup melalui kode awal yang kuat dan pantau percobaan gagal.

### Session cleanup
Endpoint `GET /api/cron/sessions` memerlukan `Authorization: Bearer <CRON_SECRET>` dan menghapus sesi yang kedaluwarsa lebih dari tujuh hari. Jadwalkan hanya jika cron cleanup memang diperlukan.

## Troubleshooting

### Build atau migrasi gagal
Periksa log deployment, `DATABASE_URL`, status migrasi, dan kompatibilitas skema. Jangan melakukan rollback skema secara manual tanpa rencana pemulihan.

### GPS tidak update
Periksa izin browser, tab aktif, dan konektivitas jaringan.

### QR scan gagal
Pastikan izin kamera tersedia, QR masih valid, dan gate berstatus AKTIF.

## Kontak Darurat
- Vercel Support: melalui dashboard penyedia.
- Database Provider: melalui kanal support penyedia.
- Application Logs: dashboard log deployment.
