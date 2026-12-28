# Standar Operasional GATEOPS

Dokumen ini menetapkan kontrol yang wajib dijaga pemilik layanan dan operator GATEOPS, terutama pada lingkungan produksi. Dokumen ini bukan catatan progres atau daftar pekerjaan pengembangan.

## 1. Prinsip layanan

1. Produksi hanya menggunakan build dan konfigurasi yang disetujui pemilik layanan.
2. Data produksi diperlakukan sebagai data sensitif; akses dibatasi berdasarkan kebutuhan tugas.
3. Perubahan data bisnis mengikuti validasi, otorisasi, transaksi, dan audit aplikasi.
4. Perubahan skema hanya melalui migrasi Drizzle yang direview.
5. Data sintetis, akun uji, secret uji, dan kredensial CI tidak boleh digunakan di produksi.
6. Dokumentasi operasional hanya menyatakan kontrol yang benar-benar diterapkan. Kontrol yang belum diimplementasikan tidak boleh dinyatakan aktif.

## 2. Identitas dan akses

- Gunakan akun individual pada platform deployment, database, dan sistem pengelolaan kode.
- Terapkan least privilege dan tinjau akses berkala.
- Super Admin hanya diberikan kepada personel berwenang.
- Jangan berbagi password, session token, QR token, registration token, atau secret.
- Cabut akses operator yang tidak lagi bertugas dan rotasi secret setelah dugaan kebocoran.

## 3. Perlindungan data

Data personel, NRP, aktivitas, tujuan, keperluan, dan koordinat GPS adalah data sensitif operasional. Jangan memasukkan data pribadi ke issue publik, log, diagnostik, atau contoh dokumentasi. Jangan mengunduh database produksi ke perangkat yang tidak dikelola organisasi. Batasi akses backup dan gunakan data sintetis untuk validasi nonproduksi. Ikuti kebijakan organisasi mengenai retensi dan penghapusan.

## 4. Keamanan aplikasi

- Seluruh akses produksi harus melalui HTTPS.
- Password menggunakan Argon2id; session token disimpan sebagai hash dan dikirim melalui cookie HttpOnly.
- Validasi input dan otorisasi dilakukan di server.
- Login menerapkan rate limiting IP; role non-Super Admin dikunci 15 menit setelah lima kegagalan.
- Respons API menggunakan Cache-Control: no-store.
- Audit log dilindungi sebagai append-only.
- Response headers aktif tercantum di production.md.
- Content Security Policy belum dikonfigurasi dan bukan kontrol aktif.

## 5. Integritas transaksi

1. Transaksi keluar/kembali diproses melalui alur scan QR resmi.
2. Jangan mengubah status kehadiran secara manual di database.
3. Jangan mengulangi transaksi gagal tanpa memeriksa riwayat dan status terkini.
4. GPS tidak menentukan status kehadiran.
5. Perubahan data bisnis dan audit harus konsisten dalam transaksi database.
6. Audit log tidak boleh diubah atau dihapus melalui operasi aplikasi biasa.

## 6. Deployment dan perubahan

- Production branch adalah main.
- Gunakan lockfile dan instalasi dependency deterministik.
- Verifikasi pipeline dan gerbang rilis sebagaimana dijelaskan di production.md.
- Gunakan database terpisah untuk preview/nonproduksi.
- Tinjau kompatibilitas migrasi dengan versi aplikasi yang sedang berjalan.
- Migrasi bersifat forward-only; pemulihan data dilakukan melalui backup/restore, bukan down migration.
- Catat deployment, persetujuan, dan perubahan konfigurasi sesuai kebijakan organisasi.

## 7. Backup dan kontinuitas layanan

Aktifkan backup otomatis dan PITR bila tersedia. Verifikasi retensi, lakukan uji pemulihan berkala di lingkungan terisolasi, dan pastikan operator memahami prosedur restore serta rollback aplikasi. Backup belum teruji tidak boleh dianggap sebagai bukti pemulihan berhasil.

## 8. Logging dan pemantauan

Pantau ketersediaan, error rate, latency, koneksi database, lock wait, deadlock, resource, dan kegagalan deployment. Log tidak boleh memuat password, token, koordinat GPS, NRP, tujuan, keperluan, atau data pribadi. Gunakan request ID untuk korelasi tanpa data sensitif.

## 9. Insiden

1. Tetapkan penanggung jawab insiden.
2. Batasi dampak dan amankan bukti yang relevan.
3. Hindari perubahan langsung pada database produksi tanpa prosedur yang disetujui.
4. Rotasi secret yang diduga terekspos.
5. Verifikasi integritas data dan fungsi layanan setelah pemulihan.
6. Catat kronologi, dampak, keputusan, dan pencegahan sesuai kebijakan organisasi.

## 10. Referensi

- README: ../README.md
- Spesifikasi Produk: PRD.md
- Panduan Operasi Produksi: production.md
- Kapasitas dan Performa: performance-scalability.md
