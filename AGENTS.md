# AGENTS.md

Dokumen ini mengatur cara agen AI dan developer mengembangkan GATEOPS. Seluruh pekerjaan harus mengikuti PRD GATEOPS (`docs/PRD.md`) sebagai satu-satunya sumber kebenaran.

---

## 1. Sumber Kebenaran

1. PRD GATEOPS adalah satu-satunya sumber kebenaran. Tidak ada dokumen, implementasi lama, atau kebiasaan framework yang boleh mengalahkannya.
2. Sebelum mengubah kode, baca bagian PRD yang relevan. Jika perubahan menyentuh beberapa area, baca semua bagian terkait.
3. Jika permintaan bertentangan dengan PRD, hentikan pekerjaan, jelaskan kontradiksinya, dan minta keputusan. Jangan menebak dan jangan diam-diam menyimpang.
4. Jika PRD tidak mengatur suatu perilaku, perilaku itu di luar lingkup dan tidak boleh diimplementasikan. Tanyakan dulu jika terasa perlu.
5. Istilah WAJIB berarti harus dipenuhi. DILARANG berarti tidak boleh diimplementasikan.

---

## 2. Larangan Mutlak: Tidak Ada Kode Setengah Jadi

Pekerjaan dianggap selesai hanya jika fitur berjalan utuh sesuai PRD. Berikut yang DILARANG:

1. Stub, mock yang menggantikan logika nyata di kode produksi, atau fungsi yang hanya mengembalikan nilai tetap.
2. Placeholder UI, seperti teks `Coming soon`, `TODO`, `Lorem ipsum`, tombol yang tidak melakukan apa-apa, atau halaman kosong.
3. Komentar `TODO`, `FIXME`, `HACK`, atau `XXX` yang menunda kewajiban PRD. Jika sesuatu belum bisa diselesaikan, jangan ditandai; hentikan dan laporkan.
4. Melewatkan validasi, otorisasi, audit, atau penanganan galat dengan alasan "nanti saja".
5. Menonaktifkan tes, `skip`, `.only`, atau `@ts-ignore` tanpa alasan tertulis dan persetujuan.
6. Menandai fitur selesai padahal hanya lulus tes unit, sementara alur pengguna belum pernah dijalankan.
7. Data dummy yang tertanam di kode produksi. Data demo hanya boleh berasal dari seed yang terpisah dan dijalankan secara eksplisit.
8. Pesan kesalahan generik seperti `Something went wrong` untuk kondisi yang sudah didefinisikan di PRD.

Jika agen menemukan kode seperti ini di repositori, agen wajib melengkapinya atau melaporkannya sebagai pekerjaan yang belum selesai. Tidak boleh dibiarkan.

---

## 3. Definisi Selesai

Setiap perubahan dianggap selesai jika seluruh butir berikut terpenuhi:

1. Kode sesuai bagian PRD yang relevan, termasuk pesan, validasi, dan kode galat yang ditetapkan.
2. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus tanpa error.
3. Tes baru ditulis untuk perilaku baru, dengan skenario dari Bagian 26.2 PRD bila berlaku.
4. Alur pengguna diverifikasi di browser. Untuk perubahan UI, jalankan `pnpm dev` dan periksa halaman secara langsung, termasuk state loading, kosong, error, dan konfirmasi.
5. Untuk perubahan yang menyentuh kamera, GPS, atau transaksi QR, uji dengan Playwright dan mock izin serta posisi, lalu catat hasilnya.
6. Audit dicatat sesuai Bagian 18 untuk setiap perubahan data bisnis.
7. Tidak ada secret, password, token, atau data sensitif di kode, log, atau pesan commit.
8. Dokumentasi di README diperbarui jika cara setup atau deploy berubah.

Agen DILARANG menyatakan pekerjaan selesai sebelum seluruh butir ini diperiksa dan hasilnya disebutkan dalam laporan.

---

## 4. Verifikasi Fungsi dan Tampilan

1. Setiap fitur diuji sebagai pengguna sungguhan, bukan hanya lewat tes unit.
2. Untuk setiap role yang terdampak, periksa:
   - Menu dan halaman yang tampil atau disembunyikan sesuai matriks PRD Bagian 5.2.
   - Akses langsung ke rute yang tidak diizinkan dialihkan.
   - Aksi yang tidak diizinkan ditolak di server, bukan hanya disembunyikan di UI.
3. Untuk tampilan, periksa di lebar 375 px, 768 px, dan 1280 px sesuai Bagian 20.6.
4. Periksa kontras, fokus keyboard, dan `aria-label` pada ikon.
5. Pastikan setiap badge status memiliki teks, bukan hanya warna.
6. Jika ada gangguan visual (tata letak rusak, teks terpotong, tombol tidak sejajar), perbaiki sebelum selesai.
7. Laporkan hasil pemeriksaan tampilan dengan jelas: apa yang diuji, di perangkat atau lebar apa, dan apa hasilnya. Jangan hanya menulis "sudah dicek".

---

## 5. Toolchain dan Instalasi

1. Agen BOLEH memasang toolchain yang dibutuhkan, misalnya Node.js 22 LTS, pnpm 9, Playwright browser, Docker, atau CLI pendukung.
2. Pemasangan dicatat di README pada bagian prasyarat, supaya developer lain bisa mereproduksinya.
3. Jangan memasang tool global yang tidak disebut di PRD atau README. Jika diperlukan, tambahkan ke `devDependencies` atau dokumentasikan.
4. Semua perintah yang dijalankan harus berjalan dari repositori, tidak bergantung pada konfigurasi pribadi mesin.
5. Perintah `pnpm setup`, `pnpm doctor`, dan `pnpm release` DILARANG ada di proyek ini. PRD Bagian 23.2 hanya mengizinkan lima perintah developer.

---

## 6. Kebijakan Dependensi

1. Gunakan versi stabil terbaru yang kompatibel dengan stack PRD Bagian 4.3. Versi pra-rilis (alpha, beta, rc, canary) DILARANG kecuali disetujui.
2. Pilih library yang aktif dipelihara, memiliki rilis stabil dalam 12 bulan terakhir, dan tidak ditandai deprecated.
3. Setiap penambahan dependensi baru WAJIB:
   - Dibenarkan dalam deskripsi pull request.
   - Dicatat di PRD Bagian 4.3 jika menambah teknologi baru, atau diperbarui jika mengubah versi utama.
   - Diperiksa lisensinya agar kompatibel dengan proyek.
4. Mengubah versi dependensi WAJIB dilakukan bersama pembaruan PRD Bagian 4.3 dalam satu perubahan, agar PRD dan kode tetap konsisten.
5. Setelah setiap perubahan dependensi, jalankan seluruh gerbang kualitas dan uji ulang fitur yang terdampak. Jangan hanya menjalankan typecheck.
6. `pnpm-lock.yaml` WAJIB ikut di-commit. Gunakan `pnpm install --frozen-lockfile` di CI.
7. Jalankan audit dependensi. Kerentanan tingkat tinggi atau kritis harus diperbaiki sebelum merge.
8. Untuk hashing password, gunakan library Argon2id yang terpelihara dan memiliki binding untuk Node.js 22. Catat nama library dan versinya di PRD Bagian 4.3.

---

## 7. Aturan Keamanan

1. Otorisasi dicek di setiap Server Action dan Route Handler, bukan hanya di UI.
2. Folder `server/` WAJIB memakai `import "server-only"`.
3. Tidak ada variabel berawalan `NEXT_PUBLIC_` yang berisi secret.
4. Password, token sesi, token QR, dan token link pendaftaran tidak pernah dicatat, disimpan mentah, atau dikirim dalam respons, kecuali respons pembuatan yang ditampilkan sekali.
5. Gunakan perbandingan constant-time untuk hash token dan secret.
6. Semua input divalidasi di server dengan Zod. Query memakai parameter binding, tidak ada string SQL yang disusun manual.
7. Header keamanan dari PRD Bagian 22 harus ada di setiap respons.
8. Request mutasi memeriksa header Origin sesuai PRD Bagian 21.3.
9. Jangan menambahkan layanan pihak ketiga yang tidak disebut PRD.

---

## 8. Aturan Data dan Transaksi

1. Setiap aksi yang mengubah lebih dari satu tabel, atau menulis audit, WAJIB berjalan dalam satu transaksi database.
2. Penguncian untuk transaksi QR memakai `SELECT ... FOR UPDATE NOWAIT`.
3. Skema hanya diubah melalui migrasi Drizzle. Dilarang mengubah database secara manual lalu menganggapnya selesai.
4. Migrasi bersifat forward-only dan mengikuti pola expand-contract (PRD Bagian 24.2).
5. Trigger append-only pada `audit_logs` WAJIB ada dan diuji.
6. Constraint di PRD (regex, unique, check, partial unique index) WAJIB ada di skema database, bukan hanya di validasi aplikasi.
7. Status kehadiran diturunkan dari tabel `activities`, bukan disimpan sebagai kolom terpisah.

---

## 9. Aturan Perubahan Lintas Dokumen

Setiap perubahan perilaku harus mengikuti urutan ini:

1. Perbarui PRD terlebih dahulu jika perilaku berubah.
2. Ubah kode sesuai PRD.
3. Perbarui tes dan skenario di PRD Bagian 26.2.
4. Perbarui README jika cara setup atau deploy berubah.
5. Jika ada keputusan produk baru, catat di PRD Bagian 28.

Perubahan kode tanpa pembaruan PRD yang sesuai dianggap tidak lengkap, kecuali perubahan itu hanya memperbaiki bug yang sudah sesuai PRD.

---

## 10. Gaya Kode

1. TypeScript strict. Tidak ada `any` tanpa alasan tertulis.
2. Nama variabel dan fungsi dalam bahasa Inggris. Teks yang tampil ke pengguna dalam bahasa Indonesia sesuai PRD.
3. Pesan teks UI mengikuti PRD secara persis, termasuk tanda baca dan huruf kapital.
4. Satu fungsi satu tanggung jawab. Logika bisnis di `server/domain/`, bukan di komponen.
5. Komponen UI memakai shadcn/ui dan token warna dari PRD Bagian 20.2. Jangan memakai warna di luar token.
6. Format tanggal, waktu, durasi, dan angka mengikuti PRD Bagian 21.1, dengan fungsi bersama di `lib/`.
7. Jangan menambahkan abstraksi, fitur, atau opsi konfigurasi yang tidak diminta PRD.

---

## 11. Git dan Commit

1. Setiap perubahan dibuat di branch terpisah, lalu digabung ke `main` melalui pull request.
2. Pesan commit ringkas dalam bahasa Inggris, dengan prefix: `feat:`, `fix:`, `chore:`, `test:`, `docs:`, `refactor:`.
3. Commit tidak boleh mengandung `.env.local`, berkas CSV personel, data demo dengan password, atau token.
4. Pull request menyebutkan bagian PRD yang dipenuhi dan skenario yang diuji.

---

## 12. Saat Ragu

1. Jika PRD tidak jelas, pilih interpretasi paling sederhana yang tidak menambah fitur, catat asumsinya, dan tanyakan.
2. Jika perubahan bersifat merusak, misalnya menghapus data atau mengubah skema yang sudah ada, berhenti dan minta konfirmasi.
3. Jika ada kontradiksi di PRD, jangan memilih diam-diam. Laporkan nomor bagian yang bertentangan.
4. Jangan menambah keputusan produk. Keputusan produk hanya datang dari pemilik proyek.

---

## 13. Format Laporan Agen

Setiap selesai mengerjakan tugas, agen melaporkan:

1. **Yang diubah:** daftar berkas dan bagian PRD yang terkait.
2. **Hasil gerbang:** typecheck, lint, test, dan build, masing-masing lulus atau gagal.
3. **Hasil verifikasi fungsi:** alur yang diuji, role yang dipakai, dan hasilnya.
4. **Hasil verifikasi tampilan:** lebar layar yang diperiksa dan temuan.
5. **Dependensi:** perubahan versi atau paket baru, dan pembaruan PRD Bagian 4.3.
6. **Yang belum selesai:** harus kosong. Jika tidak kosong, pekerjaan belum selesai dan harus dilanjutkan atau dilaporkan secara jelas.

---

## 14. Catatan untuk Pemilik Proyek

Beberapa hal dari PRD perlu diperhatikan agen saat implementasi:

- PRD menyebut "hashing Argon2id melalui library standar", tetapi Node.js tidak memiliki Argon2 bawaan. Pilih library Argon2id yang terpelihara dan catat namanya di PRD Bagian 4.3. Ini perlu keputusan kecil agar tidak tertunda.
- PRD Bagian 22.3 (Rate limit) dan Bagian 19.2 (rute) sebaiknya diverifikasi ulang saat implementasi, karena rate limit per IP memerlukan penyimpanan bersama jika berjalan di Vercel serverless. Agen perlu memutuskan mekanismenya dan mencatatnya di PRD.
- Tugas terjadwal pembersihan sesi memakai Vercel Cron. Pastikan paket Vercel yang dipakai mendukung fitur ini, atau catat alternatifnya di PRD.
