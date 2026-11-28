# PRD GATEOPS

**Personnel Presence & Movement Monitoring System**

| Atribut | Nilai |
|---|---|
| Status | Final, satu-satunya sumber kebenaran |
| Jenis produk | Aplikasi web (Next.js, TypeScript) |
| Target deployment | Vercel dengan integrasi Git, database Postgres dari Marketplace Vercel |
| Gaya desain | Apple-style modern, light mode, sidebar navigation |
| Bahasa antarmuka | Bahasa Indonesia |
| Model instalasi | Satu deployment melayani satu instansi |

### Ketentuan Membaca

1. Dokumen ini adalah satu-satunya sumber kebenaran. Dokumen lain dan implementasi sebelumnya tidak menjadi rujukan.
2. WAJIB berarti harus dipenuhi. DILARANG berarti tidak boleh diimplementasikan.
3. Hal yang tidak diatur di sini berada di luar lingkup dan tidak boleh diimplementasikan.
4. Istilah teknis tetap dalam bahasa Inggris, misalnya session, gate, dan rollback.

---

## 1. Ringkasan Produk

GATEOPS adalah aplikasi web untuk memantau kehadiran personel, mencatat transaksi keluar dan kembali melalui QR Code di setiap gate, melacak lokasi GPS personel yang sedang berada di luar, serta menyediakan riwayat dan laporan PDF.

Sistem memiliki empat role: Super Admin, Komandan, Personel, dan Persit.

### 1.1 Prinsip Inti

- Status kehadiran ditentukan otomatis oleh transaksi QR yang berhasil. Tidak ada pengubahan status secara manual.
- Status kehadiran hanya DI DALAM dan DI LUAR.
- GPS tracking aktif otomatis setelah keluar berhasil dan berhenti otomatis setelah kembali berhasil.
- Tidak ada pengajuan izin dan tidak ada notifikasi keluar-masuk.
- Setiap perubahan bisnis dan catatan audit disimpan dalam satu transaksi database.

---

## 2. Tujuan Produk

1. Memantau status kehadiran personel secara digital dan hampir real time.
2. Mencatat keluar dan kembali secara terstruktur dan tidak dapat diubah dari antarmuka.
3. Mengetahui personel yang sedang di luar, beserta gate keluar, tujuan, dan keperluannya.
4. Menampilkan lokasi terakhir personel yang sedang di luar.
5. Menyediakan Dashboard Komando untuk pengawasan.
6. Menyediakan riwayat aktivitas yang dapat difilter dan ditelusuri.
7. Menyediakan laporan PDF.
8. Memungkinkan keluarga (Persit) memantau status personel yang terhubung.
9. Mengelola personel, akun, gate, dan QR Code dalam satu sistem.
10. Memudahkan pendaftaran personel melalui link undangan dan impor massal CSV.
11. Mudah di-fork, di-clone, dan di-deploy oleh developer tanpa integrasi rumit.

---

## 3. Lingkup

### 3.1 Dalam Lingkup

- Autentikasi username dan password, sesi berbasis cookie HttpOnly, dan kontrol akses per role.
- Dashboard Komando, Dashboard Personel (Beranda), dan Dashboard Keluarga (Persit).
- Pendaftaran personel melalui link pendaftaran yang dapat dinyalakan dan dimatikan, dengan persetujuan Super Admin.
- Manajemen personel, termasuk impor massal CSV.
- Manajemen akun Super Admin dan Komandan, akun Persit, gate, dan QR Code.
- Transaksi keluar dan kembali melalui scan QR gate.
- GPS tracking selama personel berstatus DI LUAR.
- Riwayat aktivitas, filter, dan laporan PDF.
- Audit log.
- Pengaturan ganti password sendiri untuk semua role.
- Halaman setup untuk Super Admin pertama.

### 3.2 Di Luar Lingkup

Fitur berikut DILARANG diimplementasikan:

- Pengajuan dan persetujuan izin keluar.
- Notifikasi apa pun kepada pengguna melalui email, SMS, push, atau kanal lain. Toast di layar sebagai umpan balik aksi pengguna tidak termasuk notifikasi.
- Riwayat jalur GPS (route history) atau penyimpanan banyak titik GPS.
- GPS untuk Persit.
- Peta bagi Personel. Personel hanya mengirim lokasi.
- Antrean offline, retry otomatis, atau pemrosesan tertunda untuk transaksi QR dan pengiriman GPS.
- Login menggunakan QR Code.
- Ekspor Excel, CSV, dan audit log. Impor CSV untuk personel termasuk lingkup.
- Pengelompokan personel berdasarkan unit.
- Status kehadiran selain DI DALAM dan DI LUAR.
- Field foto, nomor telepon, dan mata uang.
- Mode gelap.
- Aplikasi native mobile.
- Pemisahan data antarinstansi (multi-tenant).
- Layanan autentikasi pihak ketiga.

---

## 4. Arsitektur dan Stack

### 4.1 Prinsip

Satu codebase TypeScript, satu proyek Next.js, satu database Postgres. Tidak ada layanan backend terpisah dan tidak ada lapisan proxy.

### 4.2 Diagram

```
Browser (semua role)
   |  HTTPS, cookie HttpOnly gateops_session
   v
Next.js (App Router) di Vercel
   - Halaman React (Server Components dan Client Components)
   - Server Actions untuk mutasi dari UI
   - Route Handlers untuk endpoint yang perlu URL: scan QR, laporan GPS, impor CSV, health check
   - Modul domain di server/ (aturan bisnis, otorisasi, transaksi)
   |  Drizzle ORM, koneksi DATABASE_URL
   v
Postgres (Neon via Marketplace Vercel)
   - Tabel dengan constraint dan trigger audit
   - Transaksi database untuk setiap aksi bisnis
```

### 4.3 Stack Teknologi

| Lapisan | Teknologi |
|---|---|
| Bahasa | TypeScript strict |
| Framework | Next.js 16 (App Router), React 19 |
| Styling | Tailwind CSS v4, shadcn/ui di atas Radix UI, lucide-react |
| Font | Inter melalui next/font, fallback system-ui |
| Data UI | Server Components, dan polling 15 detik dengan TanStack Query |
| ORM dan migrasi | Drizzle ORM dan Drizzle Kit |
| Database | Postgres (minimal versi 15) |
| Validasi | Zod, dipakai bersama di form dan server |
| Password | Argon2id melalui library `argon2` (v0.41.1). Format hash disimpan di kolom password_hash |
| Sesi | Token acak 32 byte, hash SHA-256 disimpan di database |
| Peta | Leaflet dan react-leaflet dengan tile OpenStreetMap |
| Scan QR | getUserMedia untuk kamera, jsQR untuk membaca frame |
| Generasi QR | Library qrcode |
| PDF | @react-pdf/renderer, dijalankan di browser |
| Package manager | pnpm 9 |
| Runtime | Node.js 22 LTS |
| Tes | Vitest (unit dan integrasi), Playwright (E2E) |
| CI | GitHub Actions |

Versi dikunci melalui `pnpm-lock.yaml`. Pembaruan versi dilakukan melalui pull request yang lulus CI.

### 4.4 Struktur Repository

```
gateops/
├── app/                     # Halaman dan Route Handlers
│   ├── (publik)/            # login, daftar, registrasi-persit
│   ├── (app)/               # halaman setelah login, dibagi per role
│   ├── setup/               # pembuatan Super Admin pertama
│   └── api/                 # health, transactions/scan, gps/report, gps, activities/report, personnel/import, cron/sessions, setup
├── components/
├── server/                  # aturan bisnis, hanya dipakai di server
│   ├── auth/                # hashing, sesi, lockout, otorisasi
│   ├── domain/              # personel, gate, transaksi, gps, persit, laporan
│   ├── db/                  # skema Drizzle, koneksi, transaksi
│   └── audit/
├── lib/                     # kode aman dipakai server dan client: format, validasi Zod, konstanta
├── drizzle/                 # migrasi SQL
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
│   └── production.md        # operasi production, terpisah dari PRD produk
├── .env.example
├── package.json
└── README.md
```

Folder `server/` WAJIB memakai `import "server-only"` agar tidak dapat terbawa ke bundle browser.

### 4.5 Aturan Akses Data

1. Seluruh akses database dilakukan di server melalui Drizzle. Browser tidak pernah terhubung langsung ke database.
2. Setiap aksi yang mengubah data WAJIB memeriksa sesi dan role di server, bukan hanya di UI.
3. Aksi yang menyentuh lebih dari satu tabel, atau menulis audit, WAJIB berjalan dalam satu transaksi database.
4. Penguncian baris untuk transaksi QR menggunakan `SELECT ... FOR UPDATE NOWAIT`.
5. Tabel tidak memiliki kebijakan akses per baris karena hanya server yang mengakses database. Jika kelak kunci database dibagikan ke pihak lain, tabel WAJIB diaktifkan RLS dengan kebijakan yang menolak akses dari role publik.

---

## 5. Peran dan Hak Akses

### 5.1 Role

| Role | Data profil | Tujuan |
|---|---|---|
| Super Admin | Nama, username, password | Pengelolaan penuh dan pengawasan |
| Komandan | NRP, nama, pangkat, jabatan, username, password | Pemantauan operasional, hanya baca |
| Personel | NRP, nama, pangkat, jabatan, username, password | Transaksi keluar dan kembali |
| Persit | Nama, username, password, dan pengaitan ke NRP personel | Pemantauan status personel terhubung |

### 5.2 Matriks Akses

| Fitur | Super Admin | Komandan | Personel | Persit |
|---|---|---|---|---|
| Dashboard Komando | Ya | Ya | Tidak | Tidak |
| Beranda Personel | Tidak | Tidak | Ya | Tidak |
| Dashboard Keluarga | Tidak | Tidak | Tidak | Ya |
| Lihat daftar personel | Ya | Ya | Tidak | Tidak |
| Tambah personel (manual atau CSV) | Ya | Tidak | Tidak | Tidak |
| Ubah data personel | Ya | Tidak | Tidak | Tidak |
| Hapus personel | Ya | Tidak | Tidak | Tidak |
| Kelola link pendaftaran personel | Ya | Tidak | Tidak | Tidak |
| Setujui pendaftaran personel | Ya | Tidak | Tidak | Tidak |
| Scan QR keluar dan kembali | Tidak | Tidak | Ya | Tidak |
| Kirim lokasi GPS sendiri | Tidak | Tidak | Ya | Tidak |
| Lihat GPS personel DI LUAR | Ya | Ya | Tidak | Tidak |
| Riwayat seluruh personel | Ya | Ya | Tidak | Tidak |
| Riwayat pribadi | Tidak | Tidak | Ya | Tidak |
| Laporan PDF | Ya | Ya | Tidak | Tidak |
| Kelola gate dan QR | Ya | Tidak | Tidak | Tidak |
| Kelola akun Super Admin dan Komandan | Ya | Tidak | Tidak | Tidak |
| Reset password seluruh akun | Ya | Tidak | Tidak | Tidak |
| Aktifkan dan nonaktifkan akun | Ya | Tidak | Tidak | Tidak |
| Registrasi Persit | Tidak | Tidak | Tidak | Ya (publik) |
| Verifikasi pengaitan Persit | Ya | Tidak | Tidak | Tidak |
| Lihat identitas dan status personel terhubung | Tidak | Tidak | Tidak | Ya |
| Audit log | Ya | Tidak | Tidak | Tidak |
| Ganti password sendiri | Ya | Ya | Ya | Ya |

### 5.3 Batasan Khusus

1. Komandan hanya membaca. Komandan tidak dapat mengubah data apa pun.
2. Personel tidak dapat melihat data, GPS, atau riwayat milik akun lain.
3. Personel tidak dapat mengubah profilnya sendiri. Hanya password yang dapat diubah.
4. Persit tidak dapat mengakses GPS, lokasi, tujuan, keperluan, waktu keluar, waktu kembali, atau riwayat.
5. Otorisasi WAJIB diperiksa di setiap aksi server, termasuk aksi yang dipanggil dari UI.

---

## 6. Model Data

Seluruh tabel memiliki primary key UUID kecuali `audit_logs`. Seluruh waktu disimpan sebagai `timestamptz` dalam UTC.

### 6.1 `accounts`

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | Primary key |
| role | enum (SUPER_ADMIN, KOMANDAN, PERSONEL, PERSIT) | Wajib |
| username | text | Wajib, unik, disimpan huruf kecil |
| password_hash | text | Wajib |
| nama | text | Wajib, 3 sampai 100 karakter |
| nrp | text | Wajib untuk KOMANDAN dan PERSONEL, unik. Null untuk lainnya |
| pangkat | text | Wajib untuk KOMANDAN dan PERSONEL, 1 sampai 100 karakter. Null untuk lainnya |
| jabatan | text | Wajib untuk KOMANDAN dan PERSONEL, 1 sampai 100 karakter. Null untuk lainnya |
| approval_status | enum (MENUNGGU, DISETUJUI) | Wajib. Akun PERSONEL hasil pendaftaran link berstatus MENUNGGU. Akun lain berstatus DISETUJUI |
| status | enum (AKTIF, NONAKTIF) | Wajib, default AKTIF |
| must_change_password | boolean | Wajib, default false |
| failed_login_count | integer | Wajib, default 0 |
| locked_until | timestamptz | Nullable |
| created_at | timestamptz | Wajib |
| updated_at | timestamptz | Wajib |

Constraint:

- `username` cocok dengan `^[a-z][a-z0-9._]{2,31}$`.
- `nrp` cocok dengan `^[0-9]{6,12}$` dan unik untuk seluruh baris.
- SUPER_ADMIN dan PERSIT memiliki `nrp`, `pangkat`, dan `jabatan` bernilai null.

Status akun yang dapat login: `status = AKTIF` dan `approval_status = DISETUJUI`.

### 6.2 `sessions`

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | Primary key |
| account_id | uuid | FK ke accounts, ON DELETE CASCADE |
| token_hash | text | Unik, SHA-256 hex dari token |
| created_at | timestamptz | Wajib |
| last_seen_at | timestamptz | Diperbarui paling sering sekali per menit |
| expires_at | timestamptz | created_at + 12 jam |
| revoked_at | timestamptz | Nullable |

### 6.3 `rate_limits`

Tabel untuk rate limiting berbasis IP (khusus login Super Admin).

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | Primary key |
| key | text | Unik, format `ip:<alamat IP>` |
| count | integer | Jumlah percobaan dalam window |
| window_start | timestamptz | Waktu mulai window (15 menit) |
| expires_at | timestamptz | Waktu kedaluwarsa entry |

Window rate limit: 15 menit, maksimal 5 percobaan per IP untuk Super Admin.

### 6.5 `registration_link`

Tabel berisi tepat satu baris.

| Kolom | Tipe | Aturan |
|---|---|---|
| id | smallint | Primary key, selalu 1 |
| token_hash | text | SHA-256 hex dari token link. Token mentah tidak disimpan |
| is_enabled | boolean | Wajib, default false |
| updated_at | timestamptz | Wajib |

### 6.6 `gates`

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | Primary key |
| name | text | Wajib, 3 sampai 100 karakter |
| location | text | Wajib, 1 sampai 200 karakter |
| status | enum (AKTIF, NONAKTIF) | Wajib, default AKTIF |
| qr_token_hash | text | Wajib, unik, SHA-256 hex. Token mentah tidak disimpan |
| qr_regenerated_at | timestamptz | Wajib |
| created_at | timestamptz | Wajib |
| updated_at | timestamptz | Wajib |

### 6.7 `activities`

| Kolom | Tipe | Aturan |
|---|---|---|
| id | uuid | Primary key |
| personnel_account_id | uuid | FK ke accounts, ON DELETE CASCADE |
| exit_gate_id | uuid | FK ke gates, ON DELETE RESTRICT |
| return_gate_id | uuid | Nullable, FK ke gates, ON DELETE RESTRICT |
| exit_at | timestamptz | Wajib |
| return_at | timestamptz | Nullable |
| tujuan | text | Wajib, 1 sampai 150 karakter setelah trim |
| keperluan | text | Wajib, 1 sampai 255 karakter setelah trim |
| status | enum (AKTIF, SELESAI) | Wajib |
| duration_seconds | integer | Nullable, terisi saat SELESAI |
| created_at | timestamptz | Wajib |

Constraint:

- AKTIF: `return_at`, `return_gate_id`, dan `duration_seconds` null.
- SELESAI: ketiganya terisi, dan `return_at >= exit_at`.
- Unique partial index pada `personnel_account_id` WHERE `status = 'AKTIF'`.

### 6.8 `gps_locations`

| Kolom | Tipe | Aturan |
|---|---|---|
| personnel_account_id | uuid | Primary key dan FK ke accounts, ON DELETE CASCADE |
| latitude | numeric(9,6) | Nullable |
| longitude | numeric(9,6) | Nullable |
| permission_state | enum (GRANTED, DENIED) | Wajib |
| gps_updated_at | timestamptz | Wajib, waktu server saat laporan diterima |

Satu baris per personel. Baris dibuat saat keluar berhasil dan dihapus saat kembali berhasil. Latitude berada di rentang -90 sampai 90, longitude di rentang -180 sampai 180.

### 6.9 `persit_links`

| Kolom | Tipe | Aturan |
|---|---|---|
| persit_account_id | uuid | Primary key dan FK ke accounts, ON DELETE CASCADE |
| requested_nrp | text | Wajib, `^[0-9]{6,12}$` |
| personnel_account_id | uuid | Nullable, terisi saat DISETUJUI. FK ke accounts, ON DELETE CASCADE |
| status | enum (MENUNGGU, DISETUJUI, DITOLAK) | Wajib, default MENUNGGU |
| reviewed_by | uuid | Nullable, id Super Admin |
| reviewed_at | timestamptz | Nullable |
| created_at | timestamptz | Wajib |

Constraint: status DISETUJUI wajib memiliki `personnel_account_id`. Status lain wajib memiliki `personnel_account_id` null.

### 6.10 `audit_logs`

| Kolom | Tipe | Aturan |
|---|---|---|
| id | bigint | Identity, primary key |
| occurred_at | timestamptz | Default now() |
| actor_account_id | uuid | Nullable, tanpa FK agar catatan tetap ada |
| actor_role | text | Nullable |
| actor_username | text | Nullable, snapshot saat kejadian |
| action | text | Wajib, dari daftar Bagian 18 |
| object_type | text | Wajib |
| object_id | text | Nullable, tanpa FK |
| metadata | jsonb | Wajib, default `{}`, hanya data aman di Bagian 18.4 |

Trigger BEFORE UPDATE dan BEFORE DELETE pada tabel ini melempar exception. Tabel bersifat append-only.

### 6.11 Invariant

1. Personel DI LUAR jika dan hanya jika ada tepat satu aktivitas AKTIF untuk personel tersebut. Status tidak disimpan sebagai kolom terpisah.
2. Setiap aktivitas AKTIF berkaitan dengan satu personel dan satu gate keluar.
3. Baris `gps_locations` hanya ada untuk personel yang memiliki aktivitas AKTIF.
4. Jumlah Super Admin dengan status AKTIF minimal satu. Sistem menolak perubahan yang membuatnya nol.
5. Token mentah (QR dan link pendaftaran) tidak pernah tersimpan di database, log, audit, atau respons, kecuali respons pembuatan atau regenerasi yang ditampilkan satu kali.

---

## 7. Akun, Autentikasi, dan Sesi

### 7.1 Username

1. Input dinormalisasi ke huruf kecil dan di-trim sebelum validasi.
2. Format: diawali huruf a sampai z, lalu huruf kecil, angka, titik, atau garis bawah. Panjang 3 sampai 32 karakter.
3. Username unik lintas seluruh role.
4. Jika sudah digunakan: `Username sudah digunakan.`

### 7.2 Password

1. Tidak ada aturan minimum panjang atau komposisi karakter.
2. Panjang 1 sampai 256 karakter. Spasi di awal dan akhir tidak dihapus.
3. Password di-hash dengan Argon2id menggunakan parameter default yang direkomendasikan library.
4. Password DILARANG dicatat dalam log, audit, atau respons.

### 7.3 Login

1. Pengguna membuka `/login`, mengisi username dan password, lalu mengirim form.
2. Server menormalisasi username dan mencari akun.
3. Jika akun role selain Super Admin terkunci (`locked_until` di masa depan), login ditolak tanpa memverifikasi password.
4. Server memverifikasi password. Jika username tidak ditemukan, server tetap menjalankan verifikasi hash dummy agar waktu respons seragam.
5. Jika password salah, `failed_login_count` bertambah satu. Pada role selain Super Admin, lima kegagalan berturut-turut mengisi `locked_until` dengan waktu sekarang ditambah 15 menit.
6. Jika password benar tetapi akun NONAKTIF atau belum DISETUJUI, server menolak dengan pesan yang sesuai. Verifikasi password dilakukan lebih dulu.
7. Jika login berhasil, `failed_login_count` direset, sesi baru dibuat, dan cookie dipasang.
8. Cookie `gateops_session`: HttpOnly, Secure, SameSite=Strict, Path=/, Max-Age 12 jam.
9. Jika `must_change_password` true, pengguna diarahkan ke `/ganti-password`. Jika tidak, diarahkan ke beranda sesuai role.

Pesan login:

| Kondisi | Pesan |
|---|---|
| Username atau password salah | `Username atau password salah.` |
| Akun terkunci | `Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.` |
| Akun NONAKTIF | `Akun tidak aktif. Hubungi Super Admin.` |
| Akun menunggu persetujuan | `Pendaftaran Anda menunggu persetujuan Super Admin.` |
| Field kosong | `Username dan password wajib diisi.` |

### 7.4 Lockout

1. Lockout berlaku untuk role Komandan, Personel, dan Persit.
2. Akun Super Admin TIDAK dikunci. Lockout tidak berlaku untuk Super Admin.
3. Lockout tidak menghasilkan audit log.
4. Setelah `locked_until` lewat, percobaan diizinkan kembali. Kegagalan dihitung ulang dari nol.

### 7.5 Sesi

1. Token sesi berupa 32 byte acak, dikodekan base64url.
2. Database hanya menyimpan SHA-256 dari token.
3. Sesi berlaku 12 jam sejak login (`expires_at`).
4. Sesi kedaluwarsa jika tidak ada aktivitas selama 2 jam. `last_seen_at` diperbarui paling sering sekali per menit.
5. Sesi dicabut saat logout, reset password, perubahan password sendiri (untuk sesi lain), nonaktifkan akun, dan penghapusan akun.
6. Setiap aksi yang memerlukan login memeriksa token, `revoked_at`, `expires_at`, idle timeout, status AKTIF, dan `approval_status` DISETUJUI.
7. Sesi kedaluwarsa lebih dari 7 hari dihapus oleh tugas terjadwal harian. Lihat Bagian 25.4.

### 7.6 Logout

Pengguna menekan Keluar. Sesi dicabut, cookie dihapus, dan pengguna diarahkan ke `/login`.

### 7.7 Ganti Password Sendiri

1. Semua role dapat mengganti password di `/pengaturan`.
2. Form berisi password lama, password baru, dan konfirmasi.
3. Password lama WAJIB benar. Password baru WAJIB berbeda dari password lama.
4. Setelah berhasil, sesi lain milik akun dicabut. Sesi saat ini tetap berlaku.
5. Dicatat sebagai `PASSWORD_CHANGED`.

### 7.8 Reset Password oleh Super Admin

1. Super Admin memilih akun, lalu mengonfirmasi reset.
2. Sistem membuat password sementara 12 karakter dari huruf A sampai Z, a sampai z, dan 0 sampai 9, dengan generator acak kriptografis.
3. Hash disimpan, `must_change_password` diset true, dan seluruh sesi akun dicabut.
4. Password sementara ditampilkan satu kali dengan tombol salin.
5. Dicatat sebagai `PASSWORD_RESET`. Password tidak dicatat.

### 7.9 Paksa Ganti Password

1. Jika `must_change_password` true, seluruh aksi selain melihat profil, ganti password, dan logout ditolak dengan kode `MUST_CHANGE_PASSWORD`.
2. Pengguna diarahkan ke `/ganti-password` dan tidak dapat membuka halaman lain.
3. Form tidak meminta password lama karena pengguna baru login dengan password sementara.
4. Setelah berhasil, `must_change_password` menjadi false dan sesi lain dicabut.
5. Password awal hasil pembuatan manual atau impor CSV TIDAK memaksa penggantian. Tanggung jawab penentuan password awal ada pada pengguna yang membuat atau mengimpor akun, dan pengguna dapat mengganti password kapan saja.

### 7.10 Aktifkan dan Nonaktifkan Akun

1. Super Admin dapat mengubah status akun Super Admin, Komandan, Personel, dan Persit.
2. Akun NONAKTIF tidak dapat login dan seluruh sesinya dicabut seketika.
3. Akun NONAKTIF tetap tampil di daftar dengan label NONAKTIF.
4. Super Admin tidak dapat menonaktifkan akunnya sendiri.
5. Sistem menolak menonaktifkan Super Admin AKTIF terakhir.
6. Personel yang sedang DI LUAR tidak dapat dinonaktifkan. Personel harus kembali melalui scan QR terlebih dahulu.
7. Perubahan dicatat sebagai `ACCOUNT_STATUS_CHANGED` dengan status sebelum dan sesudah.

### 7.11 Penghapusan Akun

1. Akun Super Admin dan Komandan tidak dapat dihapus. Keduanya hanya dapat dinonaktifkan.
2. Akun Personel dihapus melalui Bagian 9.5.
3. Akun Persit dihapus melalui Bagian 16.4.

---

## 8. Pendaftaran Personel melalui Link

### 8.1 Link Pendaftaran

1. Super Admin membuka `/pengelolaan/pendaftaran`.
2. Super Admin dapat menyalakan atau mematikan link pendaftaran.
3. Saat link dinyalakan, sistem menampilkan URL lengkap dan tombol salin. URL memuat token acak.
4. Satu link dapat dipakai oleh banyak personel. Link tidak memiliki batas jumlah pemakaian dan tidak memiliki masa kedaluwarsa.
5. Saat link dimatikan, halaman pendaftaran menampilkan pesan `Pendaftaran sedang ditutup. Hubungi Super Admin.` dan pengiriman formulir ditolak.
6. Super Admin dapat membuat ulang link. Link lama langsung tidak berlaku. Pembuatan ulang memerlukan konfirmasi dengan teks: `Link lama akan langsung tidak berlaku. Bagikan link baru sebelum melanjutkan.`
7. Token mentah link ditampilkan saat dibuat ulang dan dapat disalin selama halaman terbuka. Setelah halaman ditutup, token tidak dapat diambil lagi melalui antarmuka. Super Admin cukup membuat ulang jika lupa.
8. Pembuatan ulang dan perubahan status dicatat dalam audit sebagai `REGISTRATION_LINK_UPDATED`. Token tidak dicatat.

### 8.2 Formulir Pendaftaran Personel

Halaman publik `/daftar/[token]` berisi:

| Field | Aturan |
|---|---|
| NRP | Wajib, 6 sampai 12 digit angka |
| Nama | Wajib, 3 sampai 100 karakter |
| Pangkat | Wajib, 1 sampai 100 karakter |
| Jabatan | Wajib, 1 sampai 100 karakter |
| Username | Sesuai Bagian 7.1 |
| Password | Sesuai Bagian 7.2 |
| Konfirmasi password | Wajib sama dengan password |

Aturan:

1. Jika token tidak cocok dengan link aktif, halaman menampilkan `Link pendaftaran tidak valid.`
2. Jika link dimatikan, sesuai Bagian 8.1 poin 5.
3. Tidak ada pencocokan dengan data personel yang sudah ada, kecuali penolakan berikut.
4. Pendaftaran DITOLAK jika NRP sudah dipakai akun mana pun. Pesan: `NRP sudah terdaftar.`
5. Pendaftaran DITOLAK jika username sudah dipakai. Pesan: `Username sudah digunakan.`
6. Pendaftaran berhasil membuat akun PERSONEL dengan `approval_status` MENUNGGU dan `status` AKTIF, dalam satu transaksi, lalu dicatat sebagai `PERSONNEL_REGISTERED`.
7. Setelah berhasil, pengguna melihat `Pendaftaran berhasil. Tunggu persetujuan Super Admin sebelum dapat login.`
8. Akun MENUNGGU tidak dapat login, tidak muncul di Dashboard Komando, dan tidak dapat dipindai QR.

### 8.3 Persetujuan Pendaftaran

1. Super Admin membuka `/pengelolaan/pendaftaran`, bagian Menunggu Persetujuan.
2. Daftar menampilkan NRP, nama, pangkat, jabatan, username, dan waktu daftar, diurutkan dari yang terlama.
3. Setujui: mengubah `approval_status` menjadi DISETUJUI dan mencatat `PERSONNEL_APPROVED`. Tanpa konfirmasi.
4. Tolak: menghapus akun dan seluruh datanya, sama seperti penghapusan personel. Memerlukan konfirmasi. Dicatat sebagai `PERSONNEL_REJECTED` dengan NRP tidak disimpan di metadata.

---

## 9. Manajemen Personel

### 9.1 Field Personel

| Field | Aturan |
|---|---|
| NRP | Wajib, 6 sampai 12 digit angka, unik. Tidak dapat diubah setelah dibuat |
| Nama | Wajib, 3 sampai 100 karakter |
| Pangkat | Wajib, 1 sampai 100 karakter, teks bebas |
| Jabatan | Wajib, 1 sampai 100 karakter, teks bebas |
| Username | Sesuai Bagian 7.1 |
| Password | Wajib saat dibuat manual atau lewat impor CSV, sesuai Bagian 7.2 |

Tidak terdapat field foto, nomor telepon, unit, atau mata uang.

### 9.2 Daftar Personel

1. Hanya Super Admin dan Komandan yang dapat melihat daftar.
2. Daftar memiliki paginasi 25 baris, pencarian berdasarkan nama, NRP, dan username, serta pengurutan nama naik.
3. Filter status: Semua, AKTIF, NONAKTIF, dan Menunggu persetujuan.
4. Setiap baris menampilkan nama, NRP, pangkat, jabatan, username, status, dan status kehadiran (DI DALAM atau DI LUAR).

### 9.3 Tambah Personel Manual

1. Super Admin mengisi seluruh field di Bagian 9.1 melalui `/personel/baru`.
2. Akun langsung AKTIF dan DISETUJUI.
3. Password awal diisi Super Admin dan diserahkan kepada personel di luar sistem.
4. Dicatat sebagai `PERSONNEL_CREATED`.

### 9.4 Ubah Personel

1. Super Admin dapat mengubah nama, pangkat, jabatan, dan username.
2. NRP tidak dapat diubah.
3. Password tidak diubah dari form ini. Gunakan reset password.
4. Dicatat sebagai `PERSONNEL_UPDATED` dengan nama field yang berubah.
5. Personel tidak dapat mengubah profilnya sendiri.

### 9.5 Hapus Personel

Penghapusan bersifat permanen dan menghapus seluruh data terkait dalam satu transaksi database:

1. Akun Persit dengan status DISETUJUI yang terhubung ke personel dihapus, beserta sesinya. Setiap penghapusan dicatat sebagai `PERSIT_ACCOUNT_DELETED` dengan alasan `PERSONNEL_DELETED`.
2. Akun personel dihapus.
3. Secara kaskade terhapus: sesi personel, seluruh aktivitas personel termasuk riwayat, dan baris `gps_locations`.
4. Dicatat sebagai `PERSONNEL_DELETED` dengan ID objek. Audit TIDAK dihapus dan tetap menyimpan snapshot username pelaku. Nama dan NRP personel tidak disimpan di metadata audit.

Jika salah satu langkah gagal, seluruh transaksi dibatalkan.

Akun Persit dengan status MENUNGGU atau DITOLAK yang memiliki NRP sama TIDAK ikut dihapus. Akun tersebut tetap ada dan Super Admin menolak atau menghapusnya secara terpisah.

Konfirmasi penghapusan menampilkan: `Seluruh data personel ini akan dihapus permanen, termasuk riwayat aktivitas dan lokasi GPS. Tindakan ini tidak dapat dibatalkan.` Jika personel sedang DI LUAR, konfirmasi menambahkan: `Personel sedang DI LUAR.` Jika memiliki Persit terhubung, konfirmasi menyebutkan jumlah akun Persit yang ikut dihapus.

Audit tidak dihapus karena bersifat append-only. Catatan audit tentang personel yang sudah dihapus hanya memuat ID objek.

### 9.6 Impor Personel dari CSV

Impor CSV dirancang sederhana dan cepat digunakan.

**Halaman:** `/personel/impor`, hanya Super Admin.

**Format file:**

1. Format CSV dengan pemisah koma. Baris pertama adalah header.
2. Kolom wajib, dengan nama persis seperti berikut:

```
nrp,nama,pangkat,jabatan,username,password
```

3. Kolom boleh berurutan bebas. Header dicocokkan tanpa memperhatikan huruf besar-kecil dan spasi di sekitar nama kolom.
4. Encoding UTF-8. BOM diterima.
5. Sistem menyediakan tombol Unduh contoh berkas CSV yang berisi header dan satu baris contoh.
6. Batas 500 baris data per berkas.

**Alur:**

1. Super Admin memilih berkas, lalu menekan Pratinjau.
2. Sistem membaca berkas dan menampilkan ringkasan: jumlah baris, jumlah baris siap diimpor, dan jumlah baris yang akan dilewati, beserta alasan per baris.
3. Super Admin menekan Impor. Sistem mengimpor baris yang valid.
4. Setelah selesai, sistem menampilkan jumlah berhasil, jumlah dilewati, dan daftar baris yang dilewati dengan nomor baris dan alasannya. Daftar ini dapat diunduh sebagai CSV berisi kolom tambahan `alasan`.

**Aturan:**

1. Baris yang valid diimpor. Baris yang tidak valid dilewati dan dilaporkan. Impor tidak dibatalkan seluruhnya karena satu baris salah.
2. Baris dilewati jika:
   - Kolom wajib kosong.
   - NRP bukan 6 sampai 12 digit angka.
   - Nama kurang dari 3 atau lebih dari 100 karakter.
   - Pangkat atau jabatan lebih dari 100 karakter.
   - Username tidak sesuai Bagian 7.1.
   - NRP sudah terdaftar (sudah ada di database, atau muncul lebih dari sekali dalam berkas).
   - Username sudah dipakai (sudah ada di database, atau muncul lebih dari sekali dalam berkas).
   - Password kosong atau lebih dari 256 karakter.
3. Baris dengan NRP atau username yang sudah ada TIDAK diperbarui. Baris dilewati.
4. Setiap akun hasil impor berstatus AKTIF dan DISETUJUI.
5. Password dalam berkas di-hash sebelum disimpan. Password tidak dicatat dalam log, audit, atau laporan hasil impor.
6. Akun hasil impor TIDAK dipaksa mengganti password saat login pertama.
7. Impor dibungkus per baris dengan transaksi tersendiri agar satu kegagalan tidak membatalkan baris lain. Setiap baris yang berhasil dicatat sebagai `PERSONNEL_CREATED` dengan metadata `source: CSV_IMPORT`.
8. Berkas CSV tidak disimpan di server setelah impor selesai.
9. Ringkasan impor dicatat sebagai `PERSONNEL_IMPORTED` dengan jumlah berhasil dan jumlah dilewati, tanpa data personel.

**Tanggung jawab:** Berkas CSV berisi password dalam bentuk teks biasa. Pengguna yang mengimpor bertanggung jawab menjaga berkas tersebut dan menghapusnya setelah impor. Aplikasi menampilkan pengingat ini di halaman impor: `Berkas berisi password dalam teks biasa. Simpan dengan aman dan hapus setelah impor.`

---

## 10. Gate dan QR Code

### 10.1 Field Gate

| Field | Aturan |
|---|---|
| Nama | Wajib, 3 sampai 100 karakter |
| Lokasi | Wajib, 1 sampai 200 karakter |
| Status | AKTIF atau NONAKTIF |
| QR Code | Dibuat sistem, lihat 10.2 |

### 10.2 Pembuatan Gate dan QR

1. Super Admin membuat gate di `/pengelolaan/gate/baru` dengan nama, lokasi, dan status awal AKTIF.
2. Sistem membuat token acak 32 byte, dikodekan base64url menjadi 43 karakter.
3. Sistem menyimpan SHA-256 hex token. Token mentah tidak disimpan.
4. Token mentah ditampilkan sekali sebagai QR Code. Tersedia tombol Unduh PNG dan Cetak.
5. QR Code hanya berisi token mentah. Tidak ada URL atau metadata lain.
6. Unduhan PNG berukuran minimal 512 piksel dengan koreksi error tingkat M.
7. Dicatat sebagai `GATE_CREATED`.

### 10.3 Regenerasi QR

1. Super Admin dapat meregenerasi QR dari halaman detail gate.
2. Token baru dibuat, hash baru disimpan, dan QR lama langsung tidak berlaku.
3. Konfirmasi: `QR lama akan langsung tidak berlaku. Cetak ulang QR baru sebelum melanjutkan.`
4. Dicatat sebagai `GATE_QR_REGENERATED` dengan ID gate. Token tidak dicatat.

### 10.4 Status dan Penghapusan Gate

1. Super Admin dapat mengubah nama, lokasi, dan status gate. Perubahan status memerlukan konfirmasi.
2. Gate NONAKTIF menolak seluruh transaksi keluar dan kembali.
3. Gate tidak dapat dihapus. Gate yang tidak dipakai dinonaktifkan agar riwayat tetap utuh.
4. Dicatat sebagai `GATE_UPDATED`.

### 10.5 Validasi QR Saat Transaksi

1. Server menghitung SHA-256 hex dari token yang dipindai.
2. Server mencari gate dengan hash yang sama.
3. Jika tidak ditemukan, respons `INVALID_QR`.
4. Pencocokan hash menggunakan perbandingan constant-time.
5. Transaksi dilanjutkan ke Bagian 11 dengan `gate_id`. Status gate dibaca ulang di dalam transaksi.

| Kode | Kondisi | Pesan |
|---|---|---|
| `INVALID_QR` | Token tidak dikenal | QR gate tidak valid atau tidak dikenal. Silakan pindai lagi. |
| `GATE_INACTIVE` | Gate NONAKTIF | Gate sedang NONAKTIF. Transaksi tidak dapat diproses. |

### 10.6 Halaman Pengelolaan Gate

Daftar gate menampilkan nama, lokasi, status, dan tanggal regenerasi terakhir. Halaman detail menampilkan data gate, tombol ubah, ubah status, dan regenerasi QR. Halaman detail tidak pernah menampilkan token mentah atau QR yang sudah ada.

---

## 11. Transaksi Keluar dan Kembali

Modul ini digunakan personel untuk mencatat keluar dan kembali melalui scan QR gate.

### 11.1 Prinsip

Jenis transaksi ditentukan otomatis dari status saat ini. Personel tidak dapat memilih jenis transaksi.

| Status sebelum scan | Transaksi | Status setelah scan |
|---|---|---|
| DI DALAM | KELUAR | DI LUAR |
| DI LUAR | KEMBALI | DI DALAM |

### 11.2 Form Keluar

Form Keluar tampil hanya saat status DI DALAM.

| Field | Validasi |
|---|---|
| Tujuan | Wajib, 1 sampai 150 karakter setelah trim |
| Keperluan | Wajib, 1 sampai 255 karakter setelah trim |

1. Kamera tidak dibuka sebelum kedua field valid.
2. Tombol Lanjut nonaktif selama salah satu field belum valid.
3. Isi form dipertahankan jika transaksi gagal, dan dikosongkan setelah transaksi keluar berhasil.
4. Server juga memvalidasi kedua field. Jika tidak valid, respons `FORM_INCOMPLETE` dengan pesan `Tujuan dan keperluan wajib diisi.`

### 11.3 Alur Keluar

1. Personel membuka Beranda, status tampil DI DALAM.
2. Personel menekan Scan QR untuk Keluar.
3. Form Keluar tampil (langkah 1 dari 2).
4. Personel mengisi tujuan dan keperluan, lalu menekan Lanjut.
5. Kamera terbuka (langkah 2 dari 2). Kamera menggunakan `facingMode: environment`, atau kamera yang tersedia jika tidak ada kamera belakang.
6. Personel memindai QR gate.
7. Browser mengirim token dan isi form ke `POST /api/transactions/scan`.
8. Server memvalidasi sesi, role, status akun, token QR, status gate, dan form.
9. Server menjalankan transaksi database:
   - Mengunci baris akun personel dengan `FOR UPDATE NOWAIT`.
   - Memastikan tidak ada aktivitas AKTIF untuk personel.
   - Memastikan gate AKTIF.
   - Menyisipkan aktivitas AKTIF dengan `exit_at` waktu server, gate keluar, tujuan, dan keperluan.
   - Menghapus baris `gps_locations` lama jika ada, lalu menyisipkan baris baru dengan `latitude` dan `longitude` null dan `permission_state` GRANTED.
   - Menyisipkan audit `ATTENDANCE_EXIT`.
10. Browser menerima respons, menutup kamera, dan memulai tracking GPS (Bagian 12).
11. Beranda menampilkan DI LUAR, tujuan, keperluan, dan waktu keluar.

### 11.4 Alur Kembali

1. Personel membuka Beranda, status tampil DI LUAR.
2. Personel menekan Scan QR untuk Kembali.
3. Kamera langsung terbuka tanpa form.
4. Personel memindai QR gate. Browser mengirim token ke `POST /api/transactions/scan`.
5. Server memvalidasi seperti alur keluar.
6. Server menjalankan transaksi database:
   - Mengunci baris akun personel.
   - Mengambil aktivitas AKTIF.
   - Memastikan gate AKTIF.
   - Mengisi `return_at`, `return_gate_id`, status SELESAI, dan `duration_seconds`.
   - Menghapus baris `gps_locations`.
   - Menyisipkan audit `ATTENDANCE_RETURN`.
7. Browser menutup kamera dan menghentikan tracking GPS.
8. Beranda menampilkan DI DALAM dan ringkasan aktivitas yang baru selesai beserta durasinya.

### 11.5 Aturan Pemrosesan

1. Scan berurutan diproses berdasarkan status terbaru.
2. Satu transaksi per personel diproses dalam satu waktu. Permintaan kedua untuk personel yang sama selama transaksi pertama berjalan ditolak dengan `TRANSACTION_IN_PROGRESS`. Permintaan tidak diantrekan dan tidak diulang otomatis.
3. Jika penguncian gagal karena baris terkunci, server mengembalikan `TRANSACTION_IN_PROGRESS`.
4. Jika penyimpanan gagal di tengah jalan, seluruh perubahan dibatalkan. Tidak ada data parsial. Respons `TRANSACTION_FAILED`.
5. Jika sesi berakhir saat scan, transaksi ditolak tanpa perubahan. Kamera dihentikan. Personel harus login ulang. Kode `SESSION_EXPIRED`.
6. Jika koneksi terputus saat scan, transaksi tidak diproses. Tidak ada antrean dan tidak ada retry otomatis. Personel memeriksa status di Beranda, lalu memindai ulang secara manual.
7. Scan QR WAJIB online.
8. Penolakan (`INVALID_QR`, `GATE_INACTIVE`, `FORM_INCOMPLETE`, `SESSION_EXPIRED`, `TRANSACTION_IN_PROGRESS`) tidak mencatat audit karena tidak ada perubahan data.

### 11.6 Kondisi Kamera

| Kondisi | Perilaku |
|---|---|
| Kamera gagal dibuka | Tidak ada transaksi. Pesan kesalahan dan tombol Coba buka kamera lagi |
| Izin kamera ditolak | Tidak ada transaksi. Pesan `Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser, lalu coba lagi.` dan tombol Coba buka kamera lagi |
| QR tidak terbaca 30 detik | Kamera tetap aktif. Pesan `QR tidak terbaca. Pastikan QR berada di dalam bingkai, lalu coba lagi.` |
| QR terbaca tetapi tidak valid | Tidak ada perubahan. Pesan sesuai kode. Kamera tetap aktif |
| Transaksi diproses | Kamera dijeda selama permintaan berjalan |
| Transaksi berhasil | Kamera ditutup dan ringkasan tampil |
| Sesi berakhir | Kamera ditutup dan personel diarahkan ke login |
| Koneksi atau server error | Kamera ditutup. Pesan `NETWORK_ERROR` atau `TRANSACTION_FAILED` dan tombol Scan ulang |

### 11.7 Pesan Sukses

| Transaksi | Pesan |
|---|---|
| Keluar | `Keluar tercatat pada 25 November 2026, 17:40 melalui {nama gate}.` |
| Kembali | `Kembali tercatat pada 25 November 2026, 17:40 melalui {nama gate}. Durasi di luar: {durasi}.` |

---

## 12. GPS Tracking

### 12.1 Aktivasi dan Penghentian

1. Tracking aktif otomatis setelah keluar berhasil.
2. Tracking berhenti otomatis setelah kembali berhasil.
3. Tracking hanya berjalan saat status DI LUAR, sesi aktif, dan halaman aplikasi terbuka di browser personel.
4. Tracking tidak memerlukan aktivasi manual.
5. Tracking tidak diwajibkan ketika browser ditutup. Sistem tidak menjanjikan pelacakan saat browser tidak berjalan.

### 12.2 Interval Pengiriman

1. Interval pengiriman lokasi adalah **2 menit**.
2. Pengiriman pertama dilakukan segera setelah tracking dimulai atau izin lokasi diberikan.
3. Pengiriman tidak diantrekan dan tidak diulang. Jika satu pengiriman gagal, pengiriman berikutnya dilakukan pada interval berikutnya.
4. Setiap pengiriman berisi `permissionState` dan, jika GRANTED, `latitude` dan `longitude`.
5. Browser menggunakan `navigator.geolocation.getCurrentPosition` dengan `enableHighAccuracy: true`, `timeout: 20000`, dan `maximumAge: 0`.
6. Pengiriman dilakukan ke `POST /api/gps/report`.

### 12.3 Izin Lokasi

| Kondisi di browser | `permissionState` yang dikirim |
|---|---|
| Izin diberikan dan posisi diperoleh | GRANTED, dengan latitude dan longitude |
| Izin ditolak oleh pengguna | DENIED |
| Izin dicabut setelah sebelumnya diberikan | DENIED |
| API geolocation tidak tersedia | DENIED |
| Izin diberikan, tetapi posisi tidak tersedia atau timeout | Tidak ada pengiriman pada interval tersebut |
| Izin diberikan kembali setelah DENIED | GRANTED dengan posisi baru |

Browser memantau perubahan izin melalui `navigator.permissions.query({ name: 'geolocation' })` dan event `change`. Perubahan memicu pengiriman segera.

### 12.4 Status GPS

Status dihitung di server saat setiap permintaan menggunakan waktu server sekarang. Status tidak disimpan sebagai kolom.

Urutan evaluasi untuk personel DI LUAR:

| Urutan | Kondisi | Status GPS |
|---|---|---|
| 1 | Baris tidak ada, atau `latitude` null | TIDAK AKTIF |
| 2 | `permission_state` DENIED | OFFLINE |
| 3 | Selisih waktu sekarang dan `gps_updated_at` kurang dari atau sama dengan 3 menit | AKTIF |
| 4 | Selain kondisi di atas | OFFLINE |

Penjelasan:

- **AKTIF:** lokasi GRANTED diterima dalam 3 menit terakhir, termasuk tepat 3 menit.
- **OFFLINE:** lokasi pernah diterima tetapi sudah lebih dari 3 menit, atau izin dicabut setelah lokasi pernah diterima.
- **TIDAK AKTIF:** lokasi belum pernah diterima untuk aktivitas aktif saat ini. Termasuk izin ditolak sejak keluar.

Dengan interval 2 menit dan batas 3 menit, satu pengiriman yang gagal masih menjaga status AKTIF. Dua pengiriman berturut-turut yang gagal membuat status menjadi OFFLINE.

Status GPS tidak memengaruhi status kehadiran. Personel tetap DI LUAR walaupun GPS OFFLINE atau TIDAK AKTIF.

### 12.5 Data dan Retensi

1. Hanya satu lokasi terbaru per personel. Setiap pembaruan menggantikan lokasi sebelumnya dengan UPSERT.
2. Data yang disimpan: latitude, longitude, `permission_state`, dan `gps_updated_at`.
3. Lokasi dihapus saat kembali berhasil.
4. Tidak ada riwayat lokasi.
5. Pembaruan lokasi tidak dicatat dalam audit.

### 12.6 Pemulihan

1. Saat koneksi pulih, klien langsung mengirim lokasi dan melanjutkan interval 2 menit.
2. Tidak diperlukan scan ulang atau aktivasi manual.

### 12.7 Keterbatasan Browser

1. Jika tab berpindah ke latar belakang, browser dapat menunda eksekusi JavaScript. Pengiriman dapat tertunda, dan status menyesuaikan dengan umur `gps_updated_at`.
2. Sistem tidak memaksa tracking di latar belakang.
3. Personel diberi petunjuk di Beranda: `Biarkan halaman GATEOPS terbuka agar lokasi tetap terkirim.`

### 12.8 Akses GPS

1. Hanya Super Admin dan Komandan yang dapat membaca data GPS.
2. Dashboard GPS menampilkan peta dan daftar personel DI LUAR.
3. Setiap item menampilkan nama, NRP, pangkat, jabatan, status GPS, lokasi terakhir (latitude dan longitude enam angka di belakang koma), dan waktu update terakhir.
4. Halaman GPS memperbarui data setiap 15 detik.

---

## 13. Dashboard

### 13.1 Dashboard Komando (Super Admin dan Komandan)

**Statistik:**
- Total personel AKTIF dan DISETUJUI.
- Jumlah DI DALAM.
- Jumlah DI LUAR.
- Jumlah pendaftaran menunggu persetujuan (hanya terlihat oleh Super Admin).

**Daftar DI LUAR:** nama, NRP, pangkat, jabatan, gate keluar, tujuan, keperluan, waktu keluar, dan status GPS.

**Peta:** marker untuk personel DI LUAR yang memiliki lokasi. Setiap marker menampilkan nama, NRP, pangkat, jabatan, lokasi, waktu update, dan status GPS. Jika tidak ada, tampil empty state.

**Aktivitas terbaru:** sepuluh peristiwa terbaru dari transaksi keluar dan kembali, diurutkan dari yang terbaru. Setiap baris: nama, NRP, gate, waktu, jenis (KELUAR atau KEMBALI), dan status aktivitas.

Dashboard Super Admin memuat seluruh isi Dashboard Komandan dan menu pengelolaan.

### 13.2 Beranda Personel

- Status besar: DI DALAM atau DI LUAR.
- Jika DI LUAR: gate keluar, tujuan, keperluan, waktu keluar, durasi berjalan, dan status GPS dengan penjelasan singkat.
- Tombol utama: Scan QR untuk Keluar (saat DI DALAM) atau Scan QR untuk Kembali (saat DI LUAR).
- Ringkasan tiga aktivitas terakhir milik sendiri.
- Durasi berjalan dihitung di klien dari `exit_at` dan diperbarui setiap menit.

### 13.3 Dashboard Keluarga (Persit)

- Status pengaitan: MENUNGGU, DISETUJUI, atau DITOLAK.
- MENUNGGU: `Pengajuan pengaitan menunggu verifikasi Super Admin.`
- DITOLAK: `Pengajuan pengaitan ditolak. Hubungi Super Admin.`
- DISETUJUI: identitas personel (NRP, nama, pangkat, jabatan) dan status kehadiran DI DALAM atau DI LUAR.

### 13.4 Pembaruan Data

Dashboard dan daftar yang menampilkan status diperbarui setiap 15 detik. Polling dihentikan saat tab tidak terlihat dan dilanjutkan saat tab kembali terlihat.

---

## 14. Riwayat Aktivitas

### 14.1 Akses

- Super Admin dan Komandan: seluruh riwayat.
- Personel: hanya riwayat pribadi.
- Persit: tidak memiliki akses.

### 14.2 Field

| Field | Keterangan |
|---|---|
| Nama dan NRP | Identitas personel |
| Gate keluar | Nama gate saat keluar |
| Gate kembali | Kosong jika AKTIF |
| Waktu keluar | Waktu transaksi keluar |
| Waktu kembali | Kosong jika AKTIF |
| Tujuan dan keperluan | Isi form keluar |
| Total durasi | Kosong jika AKTIF |
| Status | AKTIF atau SELESAI |

GPS tidak termasuk dalam riwayat.

### 14.3 Filter

| Filter | Perilaku |
|---|---|
| Rentang tanggal | Dari dan sampai, inklusif, mengacu pada waktu keluar. Opsional |
| Nama | Mengandung teks, tidak peka huruf besar-kecil |
| NRP | Mengandung teks |
| Gate | Pilihan gate. Opsional |
| Tujuan | Mengandung teks, tidak peka huruf besar-kecil |
| Status | Semua, AKTIF, atau SELESAI. Default Semua |

Seluruh filter digabungkan dengan AND. Satu tombol mereset seluruh filter.

### 14.4 Pengurutan dan Paginasi

1. Default: waktu keluar, menurun.
2. Ukuran halaman 25. Kontrol: Sebelumnya, Berikutnya, dan teks `Halaman X dari Y`.
3. Ukuran halaman maksimal dari server adalah 100.
4. Perubahan filter mengembalikan ke halaman 1.

### 14.5 Riwayat Pribadi

Personel melihat aktivitas miliknya dengan kolom gate keluar, waktu keluar, waktu kembali, tujuan, keperluan, durasi, dan status. Detail aktivitas menampilkan seluruh field di 14.2. Membuka aktivitas milik orang lain menghasilkan `NOT_FOUND`.

### 14.6 Penyimpanan

Riwayat tidak dihapus otomatis. Riwayat hanya hilang saat personel dihapus (Bagian 9.5).

---

## 15. Laporan PDF

### 15.1 Akses dan Parameter

- Hanya Super Admin dan Komandan.
- Halaman `/laporan`.
- Periode: tanggal mulai dan akhir wajib, inklusif, dalam zona waktu perangkat. Diterapkan pada waktu keluar.
- Periode maksimal 31 hari. Jika melebihi, tombol nonaktif dan tampil `Periode maksimal 31 hari.`
- Filter tambahan: nama, NRP, gate, tujuan, dan status. Sama dengan filter riwayat.
- Maksimal 5.000 baris aktivitas. Jika melebihi, server mengembalikan `REPORT_TOO_LARGE` dengan pesan `Data melebihi 5.000 baris. Persempit filter.` Tidak ada PDF yang dibuat.

### 15.2 Isi Laporan

Urutan:

1. Header.
2. Ringkasan periode: jumlah transaksi, keluar, kembali, dan aktivitas AKTIF pada periode.
3. Tabel data aktivitas dengan kolom di 14.2.
4. Statistik snapshot: jumlah DI DALAM dan DI LUAR saat laporan dibuat, beserta waktu snapshot.
5. Grafik batang: jumlah keluar dan kembali per hari.

### 15.3 Layout

| Aspek | Ketentuan |
|---|---|
| Ukuran | A4 landscape |
| Margin | 36 pt seluruh sisi |
| Font | Inter yang disematkan |
| Header | Judul `Laporan Aktivitas GATEOPS`, periode, dibuat oleh (nama dan role), waktu pembuatan |
| Footer | `Dokumen dihasilkan oleh GATEOPS` di kiri dan `Halaman X dari Y` di kanan |
| Tabel | Garis tipis, header tebal, baris berselang abu-abu sangat muda, header kolom diulang di setiap halaman |
| Warna | Palet netral Bagian 20 |

Grafik digambar dengan primitif SVG di dalam @react-pdf/renderer. Sumbu Y memakai garis bantu bilangan bulat. Legenda di atas grafik.

### 15.4 Pembuatan dan Penamaan

1. PDF dibuat di browser dari data yang diterima dari `GET /api/...` atau Server Action laporan.
2. Waktu pada PDF menggunakan zona waktu perangkat.
3. Nama berkas: `GATEOPS_Laporan_<YYYY-MM-DD>_<YYYY-MM-DD>.pdf`.
4. Tombol menampilkan status loading dan nonaktif selama pembuatan.
5. Jika gagal: `Laporan gagal dibuat. Coba lagi.` dan tombol coba lagi.

---

## 16. Mode Keluarga (Persit)

### 16.1 Registrasi Persit

Halaman publik `/registrasi-persit`, dengan tautan dari halaman login.

| Field | Aturan |
|---|---|
| NRP | Wajib, 6 sampai 12 digit. NRP personel yang akan dikaitkan |
| Nama | Wajib, 3 sampai 100 karakter |
| Username | Sesuai Bagian 7.1 |
| Password | Sesuai Bagian 7.2 |

Aturan:

1. NRP harus terdaftar sebagai akun personel dengan status DISETUJUI. Jika tidak, `NRP tidak terdaftar pada data personel.`
2. Satu personel boleh memiliki beberapa akun Persit. Setiap akun Persit memiliki satu permintaan pengaitan.
3. Username sesuai aturan unik Bagian 7.1.
4. Registrasi membuat akun PERSIT dan permintaan MENUNGGU dalam satu transaksi, dicatat sebagai `PERSIT_REGISTERED`.
5. Setelah berhasil: `Registrasi berhasil. Tunggu verifikasi Super Admin sebelum login untuk melihat status personel.`

### 16.2 Status Pengaitan

| Status | Akses data personel |
|---|---|
| MENUNGGU | Tidak ada |
| DISETUJUI | Identitas dan status kehadiran |
| DITOLAK | Tidak ada |

Akun Persit dapat login selama akunnya AKTIF, dengan status pengaitan apa pun.

### 16.3 Verifikasi

1. Halaman `/keluarga/verifikasi` menampilkan permintaan dengan filter status. Default MENUNGGU, diurutkan dari yang terlama.
2. Setiap permintaan menampilkan nama Persit, username, NRP yang diajukan, waktu pengajuan, dan status.
3. Setujui: hanya untuk MENUNGGU dan personel dengan NRP tersebut ada. Tanpa konfirmasi. Mengisi `personnel_account_id`, `reviewed_by`, dan `reviewed_at`. Dicatat sebagai `PERSIT_APPROVED`.
4. Tolak: hanya untuk MENUNGGU. Dengan konfirmasi. Dicatat sebagai `PERSIT_REJECTED`.
5. Jika personel dengan NRP tersebut sudah tidak ada, tombol Setujui nonaktif dengan keterangan `NRP personel tidak ditemukan. Tolak atau hapus pengajuan ini.`
6. Perubahan status tidak dapat dibalik dari antarmuka.

### 16.4 Hapus Akun Persit

1. Super Admin dapat menghapus akun Persit dengan status apa pun.
2. Penghapusan permanen, mencabut sesi, dan menghapus `persit_links` secara kaskade.
3. Label tombol: `Cabut pengaitan dan hapus akun` untuk DISETUJUI, dan `Hapus akun` untuk lainnya. Dengan konfirmasi.
4. Dicatat sebagai `PERSIT_ACCOUNT_DELETED` dengan status sebelumnya di metadata.
5. Pengaitan tidak dapat diubah. Untuk mengganti personel, akun Persit dihapus lalu mendaftar ulang.

### 16.5 Pembatasan Data Persit

Persit hanya dapat membaca identitas personel terhubung dan status kehadiran DI DALAM atau DI LUAR. Pembatasan ini diterapkan di server pada setiap aksi, bukan di UI.

---

## 17. Pengelolaan (Super Admin)

### 17.1 Akun Super Admin dan Komandan

Halaman `/pengelolaan/akun`.

- Daftar seluruh akun dengan filter role dan status, pencarian nama, username, dan NRP, serta paginasi 25.
- Tambah akun Super Admin atau Komandan. Field: nama, username, password. Komandan juga memerlukan NRP, pangkat, dan jabatan. Dicatat sebagai `ACCOUNT_CREATED`.
- Ubah nama, pangkat, jabatan (Komandan), dan username. NRP tidak dapat diubah. Dicatat sebagai `ACCOUNT_UPDATED` dengan nama field yang berubah.
- Ubah status dan reset password sesuai Bagian 7.8 dan 7.10.

### 17.2 Ringkasan Pengelolaan

Super Admin juga memiliki akses ke:

- `/personel` dan `/personel/impor` (Bagian 9).
- `/pengelolaan/pendaftaran` (Bagian 8).
- `/pengelolaan/gate` (Bagian 10).
- `/keluarga/verifikasi` (Bagian 16).
- `/pengelolaan/audit` (Bagian 18).

---

## 18. Audit Log

### 18.1 Prinsip

1. Setiap perubahan penting dicatat.
2. Audit dan perubahan bisnis berada dalam satu transaksi database. Jika salah satu gagal, keduanya dibatalkan.
3. Audit bersifat append-only melalui aplikasi dan database. Tidak ada fitur untuk mengubah atau menghapus audit.
4. Pembacaan data dan pembaruan GPS tidak dicatat.
5. Audit tidak ikut terhapus saat personel, gate, atau akun dihapus.

### 18.2 Daftar Action

| Action | Pemicu |
|---|---|
| ACCOUNT_CREATED | Pembuatan akun Super Admin atau Komandan |
| ACCOUNT_UPDATED | Perubahan data akun Super Admin atau Komandan |
| ACCOUNT_STATUS_CHANGED | Perubahan status akun |
| PASSWORD_CHANGED | Perubahan password oleh pemilik akun |
| PASSWORD_RESET | Reset password oleh Super Admin |
| PERSONNEL_REGISTERED | Pendaftaran personel melalui link |
| PERSONNEL_APPROVED | Persetujuan pendaftaran personel |
| PERSONNEL_REJECTED | Penolakan pendaftaran personel |
| PERSONNEL_CREATED | Pembuatan personel manual atau impor CSV |
| PERSONNEL_IMPORTED | Ringkasan satu kali impor CSV |
| PERSONNEL_UPDATED | Perubahan data personel |
| PERSONNEL_DELETED | Penghapusan personel |
| REGISTRATION_LINK_UPDATED | Nyala, mati, atau pembuatan ulang link pendaftaran |
| GATE_CREATED | Pembuatan gate |
| GATE_UPDATED | Perubahan nama, lokasi, atau status gate |
| GATE_QR_REGENERATED | Regenerasi QR gate |
| PERSIT_REGISTERED | Registrasi Persit |
| PERSIT_APPROVED | Persetujuan pengaitan |
| PERSIT_REJECTED | Penolakan pengaitan |
| PERSIT_ACCOUNT_DELETED | Penghapusan akun Persit, termasuk akibat penghapusan personel |
| ATTENDANCE_EXIT | Transaksi keluar berhasil |
| ATTENDANCE_RETURN | Transaksi kembali berhasil |

### 18.3 Field

Waktu server, ID dan username pelaku, role pelaku, action, jenis objek (`account`, `personnel`, `gate`, `persit_link`, `activity`, `registration_link`), ID objek, dan metadata.

### 18.4 Metadata Aman

Metadata DILARANG berisi password, hash password, token sesi, cookie, token QR mentah, token link pendaftaran, secret, latitude, longitude, tujuan, keperluan, NRP, dan nama personel.

Metadata yang diizinkan:

- Nama field yang berubah.
- Status sebelum dan sesudah.
- ID gate dan ID aktivitas.
- Alasan dan sumber (misalnya `source: CSV_IMPORT`, `reason: PERSONNEL_DELETED`).
- Jumlah berhasil dan dilewati pada impor.

### 18.5 Filter dan Akses

1. Hanya Super Admin.
2. Filter: rentang tanggal, username pelaku, dan action.
3. Urutan: terbaru di atas. Paginasi 25.
4. Audit tidak dapat diekspor.
5. Audit disimpan tanpa batas waktu.

---

## 19. Navigasi dan Halaman

### 19.1 Menu Sidebar

| Menu | Super Admin | Komandan | Personel | Persit |
|---|---|---|---|---|
| Dashboard Komando | Ya | Ya | Tidak | Tidak |
| Data Personel | Ya | Ya | Tidak | Tidak |
| Keluar-Masuk | Tidak | Tidak | Ya | Tidak |
| GPS Tracking | Ya | Ya | Tidak | Tidak |
| Riwayat dan Laporan | Ya | Ya | Tidak | Tidak |
| Keluarga (Persit) | Ya (verifikasi) | Tidak | Tidak | Ya |
| Pengelolaan (Gate, Pendaftaran, Akun, Audit) | Ya | Tidak | Tidak | Tidak |
| Pengaturan | Ya | Ya | Ya | Ya |

Menu yang tidak diizinkan tidak ditampilkan. Akses langsung ke rute yang tidak diizinkan dialihkan ke beranda role tersebut.

### 19.2 Daftar Rute

| Rute | Role | Halaman |
|---|---|---|
| `/setup` | Publik, hanya jika belum ada Super Admin | Pembuatan Super Admin pertama |
| `/login` | Publik | Login |
| `/daftar/[token]` | Publik, jika link aktif | Pendaftaran personel |
| `/registrasi-persit` | Publik | Registrasi Persit |
| `/ganti-password` | Semua role setelah login | Wajib ganti password |
| `/komando` | Super Admin, Komandan | Dashboard Komando |
| `/personel` | Super Admin, Komandan | Daftar personel |
| `/personel/baru` | Super Admin | Tambah personel |
| `/personel/impor` | Super Admin | Impor CSV |
| `/personel/[id]` | Super Admin, Komandan | Detail personel |
| `/personel/[id]/edit` | Super Admin | Ubah personel |
| `/beranda` | Personel | Beranda |
| `/keluar-masuk/scan` | Personel | Form keluar dan scan QR |
| `/keluar-masuk/riwayat` | Personel | Riwayat pribadi |
| `/keluar-masuk/riwayat/[id]` | Personel | Detail aktivitas pribadi |
| `/gps` | Super Admin, Komandan | GPS Tracking |
| `/riwayat` | Super Admin, Komandan | Riwayat seluruh personel |
| `/riwayat/[id]` | Super Admin, Komandan | Detail aktivitas |
| `/laporan` | Super Admin, Komandan | Laporan PDF |
| `/keluarga` | Persit | Dashboard Keluarga |
| `/keluarga/verifikasi` | Super Admin | Verifikasi Persit |
| `/pengelolaan/pendaftaran` | Super Admin | Link dan persetujuan pendaftaran |
| `/pengelolaan/gate` | Super Admin | Daftar gate |
| `/pengelolaan/gate/baru` | Super Admin | Tambah gate |
| `/pengelolaan/gate/[id]` | Super Admin | Detail, ubah, regenerasi QR |
| `/pengelolaan/akun` | Super Admin | Pengelolaan akun |
| `/pengelolaan/audit` | Super Admin | Audit log |
| `/pengaturan` | Semua role | Ganti password sendiri |

### 19.3 Navigasi Mobile

1. Di bawah 768 px, sidebar berubah menjadi bottom tab bar untuk Personel dan Persit.
2. Personel: Beranda, Scan QR, Riwayat, Pengaturan.
3. Persit: Keluarga, Pengaturan.
4. Super Admin dan Komandan memakai drawer dari tombol menu.

### 19.4 Setup Super Admin Pertama

Lihat Bagian 23.4.

---

## 20. Desain UI (Apple-Style Modern)

### 20.1 Prinsip

1. Minimalis, bersih, dan lapang. Konten utama selalu menjadi pusat.
2. Hierarki lewat ukuran, berat font, dan jarak, bukan garis tebal atau warna mencolok.
3. Permukaan berlapis: latar abu-abu sangat terang, kartu putih, bayangan tipis.
4. Sudut membulat dan transisi halus.
5. Light mode saja.

### 20.2 Design Tokens

| Token | Nilai |
|---|---|
| Latar aplikasi | `#F5F5F7` |
| Permukaan kartu | `#FFFFFF` |
| Teks utama | `#1D1D1F` |
| Teks sekunder | `#6E6E73` |
| Teks tersier | `#86868B` |
| Garis pemisah | `rgba(0, 0, 0, 0.08)` |
| Aksen | `#0071E3` |
| Hover aksen | `#0077ED` |
| Sukses | `#248A3D` |
| Peringatan | `#C93400` |
| Bahaya | `#D70015` |
| Netral badge | `#E8E8ED` |
| Radius kartu | 16 px |
| Radius input dan tombol | 10 px |
| Radius badge | 999 px |
| Bayangan kartu | `0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.06)` |
| Font | Inter, fallback `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif` |
| Judul halaman | 28 px, berat 600, letter-spacing -0.02em |
| Judul kartu | 17 px, berat 600 |
| Isi | 15 px, berat 400 |
| Label kecil | 13 px, berat 500 |
| Spasi dasar | Kelipatan 4 px |
| Lebar konten maksimal | 1200 px |

### 20.3 Komponen

1. **Sidebar:** 260 px di desktop, 72 px (ikon saja) di tablet. Latar putih transparan dengan `backdrop-filter: blur(20px)`. Item aktif memakai latar abu-abu muda dan teks aksen.
2. **Header halaman:** judul besar, deskripsi singkat, dan area aksi di kanan.
3. **Kartu:** putih, radius 16 px, bayangan sesuai token, padding 20 px.
4. **Tabel:** header kecil berwarna sekunder, baris dipisah garis tipis, hover abu-abu sangat muda. Di bawah 768 px, tabel berubah menjadi daftar kartu.
5. **Tombol primer:** latar aksen, teks putih, tinggi 40 px.
6. **Tombol sekunder:** latar abu-abu netral.
7. **Tombol bahaya:** teks merah tanpa latar, latar merah pada konfirmasi.
8. **Input:** putih, border 1 px, fokus dengan ring aksen 3 px opasitas 25%.
9. **Segmented control:** untuk filter status.
10. **Dialog konfirmasi:** kartu tengah dengan latar blur, judul, deskripsi, dan dua tombol. Tombol aksi di kanan. Fokus terperangkap di dalam dialog.
11. **Sheet:** panel dari bawah di mobile untuk Form Keluar dan detail singkat.
12. **Toast:** bawah tengah, tutup otomatis 4 detik, hanya untuk umpan balik aksi.
13. **Skeleton:** untuk loading kartu dan tabel.

### 20.4 Badge Status

| Konteks | Nilai | Warna |
|---|---|---|
| Kehadiran | DI DALAM | Sukses |
| Kehadiran | DI LUAR | Peringatan |
| GPS | AKTIF | Aksen |
| GPS | OFFLINE | Peringatan |
| GPS | TIDAK AKTIF | Netral |
| Aktivitas | AKTIF | Peringatan |
| Aktivitas | SELESAI | Netral |
| Akun | AKTIF | Sukses |
| Akun | NONAKTIF | Netral |
| Akun | MENUNGGU (persetujuan) | Peringatan |
| Gate | AKTIF | Sukses |
| Gate | NONAKTIF | Netral |
| Pengaitan | MENUNGGU | Peringatan |
| Pengaitan | DISETUJUI | Sukses |
| Pengaitan | DITOLAK | Bahaya |

Setiap badge memiliki teks, tidak hanya warna.

### 20.5 State Tampilan

| State | Ketentuan |
|---|---|
| Loading awal | Skeleton sesuai bentuk konten, tanpa spinner layar penuh |
| Loading aksi | Tombol menampilkan spinner kecil dan nonaktif |
| Empty state | Ikon, judul singkat, satu kalimat. Contoh: `Belum ada personel DI LUAR.` |
| Error | Judul `Terjadi kesalahan`, pesan aman dari server, tombol Coba lagi |
| Error jaringan | `Koneksi terputus. Periksa jaringan Anda, lalu coba lagi.` |
| Konfirmasi wajib | Nonaktifkan atau aktifkan akun, reset password, hapus personel, tolak pendaftaran, tolak pengaitan, hapus akun Persit, cabut pengaitan, regenerasi QR, ubah status gate, buat ulang link pendaftaran, impor CSV |
| Tanpa konfirmasi | Setujui pendaftaran, setujui pengaitan, simpan form, ubah profil, buat data |

### 20.6 Responsif

| Breakpoint | Lebar | Perilaku |
|---|---|---|
| Mobile | Di bawah 768 px | Bottom tab atau drawer, tabel menjadi kartu |
| Tablet | 768 px sampai 1199 px | Sidebar ikon, tabel dengan kolom penting |
| Desktop | 1200 px ke atas | Sidebar penuh, tabel lengkap |

Peta di mobile tampil penuh lebar dengan daftar di bawahnya.

### 20.7 Aksesibilitas

1. Kontras minimal WCAG 2.1 AA.
2. Target sentuh minimal 44 x 44 px.
3. Seluruh elemen dapat dioperasikan dengan keyboard, dengan fokus terlihat.
4. Ikon tanpa teks memiliki `aria-label`.
5. Scan QR memiliki teks petunjuk, bukan hanya visual.
6. Dialog kembali ke pemicu saat ditutup.

### 20.8 Gerak

1. Transisi standar 200 ms, easing `cubic-bezier(0.25, 0.1, 0.25, 1)`.
2. Animasi dialog dan sheet 250 ms.
3. Jika `prefers-reduced-motion` aktif, animasi dinonaktifkan.

### 20.9 Paginasi

Ukuran halaman 25 untuk personel, riwayat, akun, audit, pendaftaran, dan pengaitan. Tombol Sebelumnya dan Berikutnya nonaktif di awal dan akhir. Perubahan filter mengembalikan ke halaman 1.

---

## 21. Konvensi Teknis

### 21.1 Format

1. Waktu disimpan dalam UTC dan ditampilkan sesuai zona waktu perangkat.
2. Format tanggal: `25 November 2026, 17:40`, bulan dalam bahasa Indonesia, jam 24 jam.
3. Durasi: `X jam Y menit` jika minimal 1 jam, `Y menit` jika kurang. Dibulatkan ke bawah ke menit penuh.
4. Angka memakai pemisah ribuan titik, misalnya `1.250`.
5. Filter tanggal dikonversi ke UTC oleh browser sebagai batas awal dan akhir hari.

### 21.2 Galat

Format galat yang dikembalikan ke UI:

```json
{ "error": { "code": "INVALID_QR", "message": "...", "requestId": "..." } }
```

| Kode | Keterangan |
|---|---|
| VALIDATION_FAILED | Input tidak valid, detail per field |
| FORM_INCOMPLETE | Tujuan atau keperluan kosong |
| UNAUTHENTICATED | Tidak ada sesi |
| SESSION_EXPIRED | Sesi kedaluwarsa atau dicabut |
| FORBIDDEN | Role tidak berhak |
| MUST_CHANGE_PASSWORD | Wajib ganti password |
| ACCOUNT_INACTIVE | Akun NONAKTIF |
| ACCOUNT_PENDING | Akun menunggu persetujuan |
| NOT_FOUND | Data tidak ada atau tidak boleh diakses |
| CONFLICT | Konflik data, misalnya NRP atau username sudah dipakai |
| TRANSACTION_IN_PROGRESS | Transaksi lain untuk personel yang sama sedang berjalan |
| INVALID_QR | QR tidak dikenal |
| GATE_INACTIVE | Gate NONAKTIF |
| REGISTRATION_CLOSED | Link pendaftaran dimatikan atau tidak valid |
| NOT_OUT | Laporan GPS dari personel yang tidak DI LUAR |
| REPORT_TOO_LARGE | Hasil melebihi 5.000 baris |
| IMPORT_TOO_LARGE | Berkas melebihi 500 baris |
| RATE_LIMITED | Terlalu banyak permintaan dalam waktu singkat |
| TRANSACTION_FAILED | Transaksi dibatalkan seluruhnya |
| INTERNAL_ERROR | Galat tak terduga, detail hanya di log server |

### 21.3 Rute Server

Mutasi dari UI menggunakan Server Actions. Route Handlers dipakai untuk endpoint yang perlu URL dan dipanggil di luar form biasa:

| Metode | Path | Hak akses | Fungsi |
|---|---|---|---|
| GET | `/api/health` | Publik | Health check |
| POST | `/api/transactions/scan` | Personel | Keluar atau kembali |
| POST | `/api/gps/report` | Personel | Kirim lokasi atau status izin |
| POST | `/api/personnel/import` | Super Admin | Impor CSV dan kembalikan ringkasan |
| GET | `/api/activities/report` | Super Admin, Komandan | Data laporan PDF |
| GET | `/api/gps` | Super Admin, Komandan | Daftar DI LUAR dengan status GPS |
| GET | `/api/setup/check` | Publik | Cek apakah Super Admin sudah ada |
| POST | `/api/setup` | Publik | Buat Super Admin pertama |
| GET | `/api/cron/sessions` | Cron (secret) | Pembersihan sesi kedaluwarsa |

Server Actions untuk login, logout, ganti password, personel, akun, gate, pendaftaran, dan persit.

Setiap request mutasi memeriksa header Origin sama dengan host aplikasi. Request dengan Origin berbeda ditolak dengan status 403.

### 21.4 Body Transaksi

`POST /api/transactions/scan`

```json
{ "token": "string base64url 43 karakter", "tujuan": "...", "keperluan": "..." }
```

`tujuan` dan `keperluan` hanya wajib saat DI DALAM.

Respons sukses:

```json
{
  "data": {
    "type": "KELUAR",
    "activityId": "uuid",
    "gateName": "Gate Utama",
    "occurredAt": "2026-11-25T10:40:00Z",
    "presence": "DI LUAR",
    "durationSeconds": null
  }
}
```

### 21.5 Body GPS

```json
{ "permissionState": "GRANTED", "latitude": -6.9667, "longitude": 110.4167 }
```

atau `{ "permissionState": "DENIED" }`. Jika GRANTED, latitude dan longitude wajib ada dan valid. Jika personel tidak AKTIF di aktivitas, respons `NOT_OUT`.

---

## 22. Keamanan

1. Hashing password Argon2id. Token sesi dan token QR hanya disimpan dalam bentuk hash.
2. Otorisasi di setiap aksi server. Pemeriksaan UI bukan batas keamanan.
3. Input divalidasi di server dengan Zod. Query memakai parameter binding.
4. Pesan login tidak membedakan username tidak ditemukan dari password salah.
5. Log tidak memuat password, token, lokasi, tujuan, keperluan, NRP, atau isi berkas CSV.
6. Header keamanan pada seluruh respons:
   - `Content-Security-Policy` dengan `script-src 'self'` dan nonce per request melalui middleware, `img-src 'self' data: blob: https://*.tile.openstreetmap.org`, `connect-src 'self'`, `frame-ancestors 'none'`.
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains`.
   - `X-Content-Type-Options: nosniff`.
   - `X-Frame-Options: DENY`.
   - `Referrer-Policy: strict-origin-when-cross-origin`.
   - `Permissions-Policy: camera=(self), geolocation=(self)`.
7. Super Admin tidak dikunci setelah kegagalan login (Bagian 7.4). Sebagai pengganti, endpoint login dibatasi laju per alamat IP (misalnya 20 percobaan per 10 menit) dengan respons `RATE_LIMITED`. Batas ini tidak menghitung sebagai lockout akun.
8. Secret dan token hanya ada di environment server. Tidak ada variabel berawalan `NEXT_PUBLIC_` yang berisi secret.
9. Berkas CSV diproses di server dan tidak disimpan setelah impor.
10. Akses kamera dan GPS hanya melalui HTTPS atau localhost.

---

## 23. Instalasi, Konfigurasi, dan Setup

Tujuan: developer yang fork atau clone repositori dapat men-deploy tanpa membaca dokumen panjang, dan tanpa menjalankan perintah khusus.

### 23.1 Variabel Lingkungan

| Variabel | Diisi oleh | Keterangan |
|---|---|---|
| `DATABASE_URL` | Otomatis dari integrasi database Vercel | Koneksi Postgres. Tidak diisi manual |
| `SESSION_SECRET` | Developer | String acak minimal 32 karakter. README menyediakan perintah pembuatannya |
| `INITIAL_ADMIN_CODE` | Developer | Kode sekali pakai untuk membuat Super Admin pertama. Dihapus dari pemakaian setelah setup selesai |

Batas maksimal: tiga variabel. `.env.example` memuat nama variabel tanpa nilai. `.env.local` masuk `.gitignore`.

Validasi variabel dilakukan saat aplikasi start. Jika ada yang kosong, halaman galat menampilkan nama variabel yang kurang dan langkah pengisiannya.

### 23.2 Perintah untuk Developer

| Perintah | Fungsi |
|---|---|
| `pnpm install` | Pasang dependensi sesuai lockfile |
| `pnpm dev` | Jalankan aplikasi lokal |
| `pnpm test` | Jalankan unit dan integrasi |
| `pnpm test:e2e` | Jalankan Playwright |
| `pnpm build` | Jalankan migrasi lalu `next build` (dipakai Vercel) |

Hanya empat perintah yang wajib diketahui developer. `pnpm test:e2e` opsional untuk pengembangan.

### 23.3 Database

1. Database dibuat dari integrasi Postgres di Marketplace Vercel, sehingga `DATABASE_URL` terisi otomatis.
2. Untuk pengembangan lokal, developer dapat memakai database hasil integrasi, atau menjalankan Postgres lewat Docker dengan `docker compose up`. File `docker-compose.yml` disediakan di repositori.
3. Migrasi dijalankan oleh `pnpm build` menggunakan Drizzle. Migrasi bersifat idempoten dan aman dijalankan berulang.

### 23.4 Setup Super Admin Pertama

1. Setelah deploy, pengguna membuka `/setup`.
2. Halaman ini aktif hanya jika belum ada Super Admin AKTIF.
3. Pengguna mengisi `INITIAL_ADMIN_CODE`, nama, username, dan password.
4. Jika kode cocok, akun Super Admin dibuat dan halaman `/setup` tertutup permanen.
5. Setelah akun pertama dibuat, `INITIAL_ADMIN_CODE` tidak lagi dipakai. Developer disarankan menghapusnya dari environment Vercel.
6. Pembuatan dicatat sebagai `ACCOUNT_CREATED` dengan metadata `source: SETUP`.
7. Percobaan kode salah dibatasi laju per IP, sama seperti login.

### 23.5 Tombol Deploy

README memuat tombol Deploy with Vercel yang membuka alur impor repositori dengan daftar environment variable. Alur: fork, klik tombol, isi `SESSION_SECRET` dan `INITIAL_ADMIN_CODE`, lalu Deploy. Database dibuat dari integrasi Marketplace. Setelah build selesai, buka `/setup`.

### 23.6 Prinsip Setup

1. Tidak ada wizard, script bootstrap, atau perintah CLI yang wajib.
2. Tidak ada secret yang dicetak ke log.
3. Migrasi yang gagal menghentikan build. Aplikasi tidak di-deploy dengan skema yang tidak cocok.

---

## 24. Deployment

### 24.1 Vercel

1. Satu project Vercel, terhubung ke repositori Git.
2. Production branch: `main`.
3. Runtime Node.js 22.
4. Build command: `pnpm build`. Install command: `pnpm install --frozen-lockfile`.
5. Region fungsi dipilih yang paling dekat dengan region database.
6. Auto deployment dapat diaktifkan atau dinonaktifkan oleh pemilik project.
7. Preview deployment mengakses database yang sama dengan production jika integrasi database tidak dipisah. README memberi peringatan ini. Pemilik fork yang membutuhkan isolasi dapat membuat database terpisah untuk preview.

### 24.2 Migrasi

1. Migrasi forward-only. Tidak ada down migration.
2. Setiap migrasi berjalan dalam transaksi.
3. Perubahan skema memakai pola expand-contract: menambah kolom atau tabel terlebih dahulu, menghapus yang lama pada rilis berikutnya.
4. Migrasi tidak boleh menghapus kolom yang masih dipakai versi aplikasi yang berjalan.

### 24.3 Rollback

1. Aplikasi: Instant Rollback di Vercel ke deployment sebelumnya.
2. Database: tidak ada rollback migrasi. Pemulihan data memakai fitur restore dari penyedia database sesuai Bagian 24.4.
3. Karena expand-contract, versi aplikasi sebelumnya tetap kompatibel dengan skema terbaru.

### 24.4 Operasi Production

Operasi production dijelaskan di `docs/production.md`, terpisah dari PRD ini. Dokumen tersebut memuat backup, pemulihan, dan checklist rilis. Kebutuhan minimum yang ditetapkan PRD:

1. Backup harian otomatis dan kemampuan pemulihan ke titik waktu minimal 7 hari.
2. Uji pemulihan dilakukan minimal sekali sebelum rilis pertama.
3. Pengujian beban sesuai Bagian 25.2 dilakukan sebelum rilis pertama.

Paket database yang dipilih harus memenuhi kebutuhan backup dan pemulihan tersebut. Pemilik instansi memverifikasi ini sebelum go-live.

---

## 25. Kebutuhan Non-Fungsional

### 25.1 Keamanan

Lihat Bagian 22.

### 25.2 Kapasitas dan Performa

Kapasitas desain:

| Parameter | Nilai |
|---|---|
| Akun personel | 2.000 |
| Gate | 100 |
| Personel DI LUAR bersamaan | 500 |
| Pengguna dashboard bersamaan | 150 |
| Laporan GPS | Sekitar 4 request per detik pada 500 personel DI LUAR (interval 2 menit) |

Target waktu respons (persentil ke-95, sisi server):

| Operasi | Target |
|---|---|
| Login | 1,5 detik atau kurang |
| Muat dashboard | 1,5 detik atau kurang |
| Transaksi scan | 1,5 detik atau kurang |
| Laporan GPS | 500 ms atau kurang |
| Riwayat dengan filter | 1,5 detik atau kurang |
| Pembuatan PDF 5.000 baris di browser | 10 detik atau kurang |

Pengujian beban WAJIB dijalankan sebelum rilis pertama dengan kapasitas di atas.

### 25.3 Konsistensi

1. Transaksi keluar dan kembali atomik (Bagian 11).
2. Audit dan perubahan bisnis dalam satu transaksi.
3. Status kehadiran tetap benar walaupun GPS gagal.
4. Tidak ada retry otomatis untuk transaksi QR dan GPS.
5. Status kehadiran selalu konsisten dengan tabel aktivitas (Bagian 6.9).

### 25.4 Pembersihan Otomatis

1. Sesi yang kedaluwarsa lebih dari 7 hari dihapus setiap hari.
2. Baris GPS dihapus saat kembali berhasil.
3. Tidak ada penghapusan data lain, kecuali penghapusan personel oleh Super Admin.

Pembersihan sesi dijalankan oleh scheduled job (cron) harian ke route `/api/cron/sessions`, yang hanya menerima request dengan secret `CRON_SECRET`. Di Vercel, ini dijalankan melalui Vercel Cron Job; di platform lain, gunakan scheduler eksternal (misalnya cron job tradisional, GitHub Actions, atau AWS EventBridge) yang memanggil endpoint tersebut dengan header `Authorization: Bearer <CRON_SECRET>`.

### 25.5 Observabilitas

1. Log terstruktur JSON dengan `requestId`, endpoint, role, dan durasi.
2. Log tidak memuat data sensitif sesuai Bagian 22.
3. Log dilihat di Vercel Logs.
4. `GET /api/health` memeriksa koneksi database dan mengembalikan `{ "status": "ok" }`.
5. Tidak ada layanan pelacakan galat pihak ketiga pada rilis ini.

### 25.6 Kompatibilitas

| Platform | Dukungan |
|---|---|
| Chrome dan Edge, dua versi terakhir | Penuh |
| Firefox, dua versi terakhir | Penuh |
| Safari macOS, dua versi terakhir | Penuh |
| Safari iOS dan iPadOS 16.4 ke atas | Penuh |
| Chrome Android 10 ke atas | Penuh |
| Internet Explorer | Tidak didukung |

### 25.7 Ketersediaan

Target ketersediaan bulanan 99,5 persen, bergantung pada SLA Vercel dan penyedia database.

### 25.8 Retensi dan Privasi

| Data | Retensi | Akses |
|---|---|---|
| Lokasi GPS | Dihapus saat personel kembali | Super Admin dan Komandan |
| Riwayat aktivitas | Tanpa batas, dihapus saat personel dihapus | Super Admin dan Komandan. Personel untuk datanya sendiri |
| Audit log | Tanpa batas | Super Admin |
| Sesi kedaluwarsa | Dihapus setelah 7 hari | Sistem |
| Token mentah QR dan link | Tidak disimpan | Tidak ada |
| Password | Hanya hash | Tidak ada yang dapat melihat |
| Berkas CSV impor | Tidak disimpan | Tidak ada |

---

## 26. Pengujian dan Gerbang Kualitas

### 26.1 Lapisan

| Lapisan | Alat | Cakupan |
|---|---|---|
| Unit | Vitest | Format waktu dan durasi, status GPS, validasi Zod, parser CSV, hashing dan sesi |
| Integrasi | Vitest terhadap Postgres sungguhan (Docker di CI) | Server Actions dan Route Handlers per role, transaksi, audit, trigger append-only |
| E2E | Playwright | Alur di Bagian 27 |

### 26.2 Skenario Wajib

| ID | Skenario | Lapisan |
|---|---|---|
| S-01 | Setup Super Admin pertama, lalu `/setup` tertutup | Integrasi, E2E |
| S-02 | Login berhasil dan gagal, cookie dengan atributnya, sesi kedaluwarsa dan idle timeout | Integrasi, E2E |
| S-03 | Lockout untuk Komandan, Personel, dan Persit setelah lima kegagalan. Super Admin tidak terkunci | Integrasi |
| S-04 | Rate limit login per IP | Integrasi |
| S-05 | Link pendaftaran dinyalakan, dimatikan, dan dibuat ulang. Link lama tidak berlaku | Integrasi, E2E |
| S-06 | Pendaftaran personel: NRP ganda ditolak, username ganda ditolak, akun MENUNGGU tidak bisa login | Integrasi, E2E |
| S-07 | Persetujuan dan penolakan pendaftaran personel | Integrasi, E2E |
| S-08 | Impor CSV: header tidak lengkap, baris valid masuk, baris tidak valid dilewati dengan alasan, NRP dan username ganda ditolak, batas 500 baris | Unit, integrasi, E2E |
| S-09 | Tambah personel manual dan ubah data, NRP tidak dapat diubah | Integrasi |
| S-10 | Hapus personel menghapus akun Persit terverifikasi, sesi, aktivitas, dan GPS. Audit tetap ada | Integrasi |
| S-11 | Gate dan QR: token ditampilkan sekali, hash tersimpan, regenerasi membatalkan QR lama | Integrasi |
| S-12 | Keluar tercatat, form tidak valid tidak membuka kamera | Integrasi, E2E |
| S-13 | QR tidak valid tidak mengubah status, gate NONAKTIF ditolak | Integrasi, E2E |
| S-14 | Kembali tercatat, durasi dihitung, GPS dihapus | Integrasi, E2E |
| S-15 | Dua transaksi bersamaan untuk personel sama, yang kedua ditolak | Integrasi |
| S-16 | Kegagalan di tengah transaksi membatalkan seluruh perubahan dan audit | Integrasi |
| S-17 | Sesi berakhir saat scan menolak transaksi dan menghentikan kamera | E2E |
| S-18 | Koneksi putus saat scan tidak menghasilkan transaksi dan tidak ada retry | E2E |
| S-19 | Status GPS AKTIF, OFFLINE, dan TIDAK AKTIF, termasuk batas tepat 3 menit dan satu kali kirim gagal | Unit, integrasi |
| S-20 | Interval 2 menit pada klien dan pemulihan setelah koneksi kembali | E2E |
| S-21 | Riwayat dengan filter dan paginasi, laporan PDF dengan batas periode dan baris | Integrasi, E2E |
| S-22 | Komandan tidak dapat mengakses rute dan aksi pengelolaan. Personel tidak dapat melihat data orang lain. Persit tidak dapat melihat GPS | Integrasi, E2E |
| S-23 | Reset password menampilkan password sementara, wajib ganti, sesi lain dicabut | Integrasi, E2E |
| S-24 | Audit tidak dapat diubah atau dihapus melalui trigger | Integrasi |
| S-25 | Deploy ke Vercel dari repositori hasil fork berhasil tanpa perintah lokal | Deployment |

### 26.3 Gerbang CI

Setiap pull request ke `main` WAJIB lulus:

1. Lint dan format.
2. Typecheck.
3. Unit test.
4. Integrasi terhadap Postgres (container di CI), termasuk migrasi.
5. E2E Playwright.
6. Build aplikasi.
7. Audit dependensi, gagal jika ada kerentanan tingkat tinggi atau kritis.

### 26.4 Definition of Done per Fitur

1. Kode, migrasi, dan tes tersedia.
2. Tes lulus di CI.
3. Audit dicatat jika menyentuh data bisnis atau akses sensitif.
4. Seluruh state tampilan (loading, empty, error, konfirmasi) mengikuti Bagian 20.5.
5. Tidak ada secret, log sensitif, atau akses langsung ke database dari browser.
6. README diperbarui jika cara deploy atau setup berubah.

---

## 27. Kriteria Penerimaan Fungsional

| ID | Kebutuhan | Skenario |
|---|---|---|
| FR-01 | Login dengan username dan password | S-02 |
| FR-02 | Empat role dengan hak akses sesuai matriks | S-22 |
| FR-03 | Akses dibatasi di setiap aksi server | S-22 |
| FR-04 | Lockout 15 menit setelah lima kegagalan untuk non-Super Admin | S-03 |
| FR-05 | Super Admin tidak dikunci | S-03 |
| FR-06 | Cookie HttpOnly, Secure, SameSite=Strict | S-02 |
| FR-07 | Sesi 12 jam dan idle 2 jam | S-02 |
| FR-08 | Setup Super Admin pertama dengan kode, lalu tertutup | S-01 |
| FR-09 | Link pendaftaran nyala atau mati, banyak pemakai, tanpa kedaluwarsa | S-05 |
| FR-10 | Pendaftaran personel ditolak jika NRP atau username sudah dipakai | S-06 |
| FR-11 | Pendaftaran personel menunggu persetujuan Super Admin | S-06, S-07 |
| FR-12 | Impor CSV dengan baris valid masuk dan baris tidak valid dilaporkan | S-08 |
| FR-13 | Password awal impor ditentukan di CSV | S-08 |
| FR-14 | Tambah dan ubah personel, NRP tidak dapat diubah | S-09 |
| FR-15 | Hapus personel menghapus seluruh data terkait, audit tetap ada | S-10 |
| FR-16 | Gate dengan QR token 256-bit, hanya hash tersimpan | S-11 |
| FR-17 | Regenerasi QR membatalkan QR lama | S-11 |
| FR-18 | Gate NONAKTIF menolak transaksi | S-13 |
| FR-19 | Keluar hanya setelah form valid | S-12 |
| FR-20 | Jenis transaksi otomatis dari status | S-12, S-14 |
| FR-21 | Transaksi atomik | S-16 |
| FR-22 | Transaksi kedua untuk personel sama ditolak saat transaksi berjalan | S-15 |
| FR-23 | QR tidak valid tidak mengubah status | S-13 |
| FR-24 | Sesi berakhir menolak scan | S-17 |
| FR-25 | Koneksi putus tidak menghasilkan antrean atau retry | S-18 |
| FR-26 | Tracking GPS otomatis aktif setelah keluar dan berhenti setelah kembali | S-14, S-20 |
| FR-27 | Interval kirim GPS 2 menit | S-20 |
| FR-28 | Status GPS AKTIF dalam 3 menit terakhir | S-19 |
| FR-29 | Status GPS OFFLINE setelah lebih dari 3 menit | S-19 |
| FR-30 | Status GPS TIDAK AKTIF jika belum pernah menerima lokasi | S-19 |
| FR-31 | Status GPS tidak memengaruhi status kehadiran | S-19 |
| FR-32 | Satu lokasi terbaru per personel | S-20 |
| FR-33 | Riwayat dengan filter dan urutan terbaru | S-21 |
| FR-34 | Riwayat tidak terhapus otomatis | S-21 |
| FR-35 | Laporan PDF maksimal 31 hari dan 5.000 baris | S-21 |
| FR-36 | Persit registrasi dengan NRP personel disetujui | S-22 |
| FR-37 | Persit hanya melihat identitas dan status kehadiran | S-22 |
| FR-38 | Super Admin menyetujui, menolak, atau menghapus Persit | S-22 |
| FR-39 | Reset password dengan password sementara yang ditampilkan sekali | S-23 |
| FR-40 | Audit dicatat dalam transaksi yang sama dan append-only | S-24 |
| FR-41 | Tidak ada notifikasi apa pun | Seluruh |
| FR-42 | Deploy dari fork melalui Vercel tanpa perintah lokal | S-25 |

---

## 28. Keputusan Produk yang Sudah Ditetapkan

Bagian ini mencatat keputusan agar tidak ditafsirkan ulang.

| Topik | Keputusan |
|---|---|
| Status GPS AKTIF | 3 menit sejak lokasi GRANTED terakhir |
| Interval kirim GPS | 2 menit |
| Lockout Super Admin | Tidak ada. Digantikan rate limit per IP pada login |
| Penghapusan personel | Seluruh data terkait ikut terhapus permanen. Audit tetap disimpan |
| Pendaftaran personel | Satu link yang dapat dinyalakan dan dimatikan, dipakai banyak orang, tanpa kedaluwarsa, dengan persetujuan Super Admin |
| Data formulir pendaftaran | NRP, nama, pangkat, jabatan, username, password. Tanpa pencocokan data, kecuali NRP atau username ganda |
| Impor CSV | Sederhana. Baris valid masuk, baris tidak valid dilewati dan dilaporkan. Password awal ditentukan di CSV dan menjadi tanggung jawab pengguna |
| Ganti password setelah impor | Tidak dipaksa |
| Cakupan fitur | Seluruh fitur masuk lingkup, termasuk Persit, GPS, PDF, dan audit |
| Pemisahan data | Tidak ada. Satu deployment untuk satu instansi |
| Stack | Satu proyek Next.js TypeScript, Postgres via Marketplace Vercel, Drizzle |
| Deployment developer | Fork, tombol Deploy, tiga variabel, halaman `/setup` |

---

Demikian PRD GATEOPS. Jika ada bagian yang ingin diubah atau diperdalam, sebutkan nomor bagiannya.
