# Kapasitas dan Performa GATEOPS

Dokumen ini menetapkan profil kapasitas desain, target layanan, dan prosedur validasi performa. Angka target adalah kriteria penerimaan operasional, bukan jaminan kapasitas tanpa pengukuran pada konfigurasi deployment dan database yang digunakan.

## 1. Profil kapasitas desain

| Parameter | Profil desain |
|---|---:|
| Akun personel | 2.000 |
| Gate | 100 |
| Personel DI LUAR bersamaan | 500 |
| Pengguna dashboard bersamaan | 150 |
| Laporan GPS | Sekitar 4 request/detik pada 500 personel DI LUAR dengan interval 2 menit |

## 2. Target waktu respons

Target p95 sisi server:

| Operasi | Target |
|---|---:|
| Login | ≤ 1,5 detik |
| Memuat dashboard | ≤ 1,5 detik |
| Transaksi scan | ≤ 1,5 detik |
| Laporan GPS | ≤ 500 ms |
| Riwayat dengan filter | ≤ 1,5 detik |
| Pembuatan PDF 5.000 baris di browser | ≤ 10 detik |

Evaluasi p50 dan p99, throughput, tingkat keberhasilan, dan error rate. Pisahkan respons 4xx yang memang diharapkan dari kegagalan layanan.

## 3. Batas keselamatan

- Jalankan load test hanya pada lingkungan pra-produksi terisolasi dengan data sintetis.
- Dilarang mengarahkan load generator ke aplikasi atau database produksi.
- Gunakan database khusus yang dapat dipulihkan atau di-reset.
- Jangan menggunakan kredensial atau data personel nyata.
- Hentikan pengujian bila CPU database, koneksi, lock wait, atau error rate melewati ambang keselamatan operator.
- Catat versi aplikasi, konfigurasi runtime, tier database, region, dataset, dan profil beban.

## 4. Profil workload

| Workload | Komponen | Metrik |
|---|---|---|
| Login dan sesi | Argon2id, session lookup, rate limiter | p50/p95/p99, request/detik, 401/429/5xx |
| Scan/check-in | Row lock, constraint, audit write | Latensi, konflik, deadlock, lock wait |
| Riwayat/laporan | Filter tanggal, join, sorting | Latensi, rows scanned/returned, query plan |
| Administrasi akun | Read/write dan audit | Latensi, koneksi database, error rate |
| GPS | Validasi dan database write | Latensi, invalid input, write/detik |

## 5. Tahapan validasi

1. Baseline: satu virtual user selama lima menit setelah warm-up dua menit.
2. Ramp: 1, 5, 10, 25, lalu 50 virtual users; tahan setiap tingkat tiga menit.
3. Sustained: tahan beban puncak pra-produksi yang disepakati selama 30 menit.
4. Spike: naikkan beban sementara hingga dua kali beban puncak yang disepakati, lalu ukur pemulihan.
5. Soak: jalankan beban puncak selama dua jam untuk memantau memori, koneksi, dan degradasi latensi.

Tingkat concurrency contoh adalah urutan pengujian. Tetapkan beban representatif berdasarkan estimasi penggunaan instansi sebelum pengujian.

## 6. Kriteria penerimaan

Sebelum pengujian, pemilik layanan menyetujui beban puncak dan anggaran latency/error. Hasil diterima jika target p95/p99 terpenuhi, throughput sesuai profil, 5xx terkendali, koneksi database tidak habis, antrean tidak tumbuh tanpa batas, tidak ada deadlock yang mengganggu transaksi, aplikasi pulih setelah spike, dan resource tidak terus meningkat selama soak. Rata-rata latency rendah saja tidak cukup.

## 7. Evaluasi query dan index

1. Ambil SQL aktual yang dijalankan aplikasi.
2. Jalankan EXPLAIN (ANALYZE, BUFFERS) pada dataset pra-produksi representatif.
3. Periksa index yang ada, selectivity, dan jumlah baris yang dibaca.
4. Bandingkan peningkatan read dengan biaya insert/update dan penyimpanan index.
5. Tambahkan migrasi index hanya jika query plan dan workload terukur mendukungnya.
6. Ulangi workload yang sama dan simpan perbandingan sebelum/sesudah.

Prioritas pemeriksaan mencakup laporan rentang tanggal, pencarian scan, sesi aktif, dan filter akun/personel. Daftar ini bukan pernyataan bahwa index tertentu hilang.

## 8. Bukti pengukuran

Setiap validasi kapasitas menyimpan laporan CSV/HTML dan mencatat waktu, lingkungan, region, konfigurasi deployment, commit aplikasi, versi Node.js/pnpm, tier database, ukuran dataset, tool dan versi, profil workload, concurrency, throughput, p50/p95/p99, error rate, resource aplikasi/database, lock wait, deadlock, query lambat, query plan, bottleneck, dan tindakan korektif.

Hasil hanya berlaku untuk konfigurasi dan dataset yang diuji. Ulangi validasi setelah perubahan besar pada aplikasi, database, region, atau pola penggunaan.
