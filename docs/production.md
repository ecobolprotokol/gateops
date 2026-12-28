# Panduan Operasi Produksi GATEOPS

Dokumen ini menetapkan prosedur operasi deployment GATEOPS, perlindungan data, backup, pemulihan, pemantauan, dan penanganan insiden untuk instalasi yang melayani data personel sebenarnya.

## 1. Tanggung jawab operasional

Pemilik layanan menetapkan operator untuk platform aplikasi/domain, database dan backup, pengelolaan secret, pemantauan, serta penanganan insiden. Akses produksi diberikan berdasarkan kebutuhan tugas dan dicabut ketika tidak lagi diperlukan. Gunakan akun individual pada platform penyedia.

## 2. Konfigurasi produksi

| Variabel | Ketentuan |
|---|---|
| DATABASE_URL | Koneksi PostgreSQL produksi dengan TLS dan hak akses minimum |
| SESSION_SECRET | Secret acak minimal 32 karakter; konsisten pada seluruh instance |
| INITIAL_ADMIN_CODE | Kode kuat untuk Super Admin pertama; hapus setelah setup selesai |
| CRON_SECRET | Secret khusus scheduler sesi; wajib jika endpoint cron diaktifkan |

Simpan nilai pada secret manager. Jangan menaruh secret di repository, build log, issue, atau dokumentasi. Gunakan database terpisah untuk preview dan pengujian.

## 3. Aktivasi instalasi

1. Provision PostgreSQL dan konfigurasi DATABASE_URL.
2. Konfigurasi SESSION_SECRET dan INITIAL_ADMIN_CODE.
3. Deploy menggunakan Node.js 22, pnpm install --frozen-lockfile, dan pnpm build.
4. Build menjalankan migrasi Drizzle sebelum next build; kegagalan migrasi harus menghentikan deployment.
5. Verifikasi GET /api/health menghasilkan HTTP 200.
6. Pada instalasi baru, buka /setup dan buat Super Admin pertama.
7. Hapus INITIAL_ADMIN_CODE dari environment produksi setelah setup.
8. Verifikasi login, akses role, gate/QR, transaksi keluar-kembali, GPS, riwayat, dan laporan.

Jangan jalankan setup ulang pada instalasi yang sudah memiliki Super Admin aktif.

## 4. Gerbang rilis

Sebelum deployment dipromosikan, pastikan pipeline yang berlaku selesai tanpa kegagalan, migrasi direview, backup tersedia, environment menggunakan nilai produksi, database target benar, health check berhasil, dan alur bisnis penting diverifikasi. Operator harus memahami rollback aplikasi dan pemulihan database.

CI yang tersedia menjalankan instalasi dependency terkunci, migrasi PostgreSQL, typecheck, lint, unit/integration tests, dan Playwright browser smoke tests. CI tidak menjalankan full E2E suite, production build, atau dependency vulnerability audit. Jangan menganggap pemeriksaan tersebut telah dilakukan oleh pipeline.

## 5. Backup dan pemulihan

### Kebijakan backup

- Aktifkan backup otomatis pada penyedia database.
- Aktifkan point-in-time recovery bila tersedia.
- Tetapkan retensi sesuai kebijakan organisasi dan kebutuhan pemulihan.
- Batasi akses backup karena memuat data personel dan aktivitas.
- Verifikasi pengaturan aktual pada dashboard penyedia; jangan mengasumsikan fitur aktif secara default.

### Prosedur restore

1. Deklarasikan insiden dan tunjuk operator pemulihan.
2. Batasi mutasi aplikasi jika diperlukan untuk menjaga konsistensi.
3. Pilih backup/titik waktu pemulihan yang disetujui.
4. Pulihkan ke database terisolasi terlebih dahulu bila memungkinkan.
5. Verifikasi skema, relasi, akun, aktivitas, dan audit log.
6. Arahkan aplikasi ke database hasil pemulihan setelah persetujuan pemilik layanan.
7. Verifikasi health endpoint dan alur bisnis utama.
8. Catat titik pemulihan, potensi kehilangan data, durasi, dan tindakan korektif.

Lakukan uji restore berkala. Backup yang belum pernah diuji tidak boleh dianggap sebagai bukti pemulihan berhasil.

## 6. Migrasi dan rollback

Migrasi skema dikelola melalui Drizzle dan bersifat forward-only. Jangan mengubah skema manual atau menjalankan down migration yang tidak disediakan. Gunakan pola expand-contract dan pastikan kompatibilitas versi aplikasi. Jika deployment bermasalah, rollback aplikasi hanya ke versi yang kompatibel dengan skema aktif. Kerusakan data memerlukan prosedur restore database; rollback aplikasi tidak memulihkan data.

## 7. Pemantauan dan alert

| Area | Sinyal |
|---|---|
| Ketersediaan | HTTP 5xx, health check, kegagalan koneksi database |
| Performa | p50/p95/p99 latency, throughput, timeout |
| Database | CPU, memori, koneksi aktif, pool wait, lock wait, deadlock, query lambat |
| Aplikasi | CPU, memori, restart, error runtime |
| Deployment | build gagal, migrasi gagal, perubahan environment |
| Keamanan | kegagalan login, lonjakan rate limit, akses tidak sah |

Log tidak boleh memuat password, token, koordinat GPS, NRP, tujuan, keperluan, atau isi CSV. Gunakan request ID untuk korelasi tanpa data pribadi. GET /api/health hanya memeriksa query database sederhana, bukan seluruh fungsi aplikasi.

## 8. Kontrol keamanan aktif

Header yang dikonfigurasi aplikasi:
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- Referrer-Policy: strict-origin-when-cross-origin
- Permissions-Policy: camera=(self), geolocation=(self)
- X-Permitted-Cross-Domain-Policies: none
- Strict-Transport-Security: max-age=63072000; includeSubDomains pada production
- Cache-Control: no-store, max-age=0 pada seluruh endpoint API

Content Security Policy belum dikonfigurasi dan bukan kontrol aktif. Kontrol autentikasi mencakup Argon2id, session token hash dengan cookie HttpOnly, rate limit login IP, lockout 15 menit setelah lima kegagalan untuk role non-Super Admin, validasi/otorisasi server, dan audit append-only.

Reverse proxy harus dikonfigurasi agar alamat IP klien yang diteruskan tepercaya. Jangan menganggap header IP yang dikirim langsung oleh klien sebagai identitas tepercaya.

## 9. Pembersihan sesi terjadwal

GET /api/cron/sessions menghapus sesi yang kedaluwarsa lebih dari tujuh hari. Endpoint membutuhkan header Authorization: Bearer <CRON_SECRET>. Repository tidak menetapkan jadwal cron. Jika pembersihan terjadwal diaktifkan, konfigurasi scheduler platform/eksternal untuk memanggil endpoint setiap hari. Simpan CRON_SECRET pada secret store scheduler dan platform; jangan menaruhnya pada URL atau log.

## 10. Penanganan gangguan

- **Aplikasi tidak tersedia:** periksa deployment, runtime logs, health endpoint, konektivitas database, dan koneksi pool. Evaluasi rollback dengan memperhatikan kompatibilitas skema.
- **Migrasi gagal:** hentikan promosi deployment, simpan log tanpa secret, periksa status migrasi dan koneksi. Jangan mengubah tabel migrasi/skema manual untuk melewati kegagalan.
- **Transaksi QR gagal:** periksa sesi, gate, koneksi, dan lock contention. Konflik dapat menghasilkan HTTP 409. Jangan retry otomatis; periksa aktivitas sebelum tindakan lanjutan.
- **GPS tidak diperbarui:** periksa izin browser, HTTPS, status DI LUAR, dan jaringan. GPS tidak menentukan status kehadiran.
- **Dugaan insiden keamanan:** batasi dampak, amankan bukti, rotasi secret terdampak, tinjau audit log dan akses platform, lalu ikuti kebijakan pelaporan organisasi.

## 11. Kapasitas layanan

Kapasitas desain dan target waktu respons harus diverifikasi pada lingkungan pra-produksi yang merepresentasikan konfigurasi produksi. Lihat performance-scalability.md. Jangan menyatakan kapasitas terjamin tanpa hasil pengukuran yang dapat direproduksi.

## 12. Referensi

- README GATEOPS: ../README.md
- Spesifikasi Produk: PRD.md
- Kapasitas dan Performa: performance-scalability.md
- Standar Operasional: AGENTS.md
