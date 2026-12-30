# GateOps Android
Aplikasi Android WebView untuk https://yonzipur.vercel.app/. Backend Vercel dan Neon tetap terpisah. APK debug hanya untuk pengujian.

## Build lokal
Node.js 22, JDK 21, Android SDK 35. Gunakan langkah workflow .github/workflows/android-build.yml sebagai sumber utama, termasuk penyalinan MainActivity.java dan deklarasi izin manifest. Perintah Capacitor saja belum menghasilkan integrasi native lengkap.

## Checklist pengujian perangkat
- [ ] Instal APK debug dan buka halaman resmi.
- [ ] Login, tutup dan buka kembali aplikasi, lalu logout.
- [ ] Uji navigasi kembali dan pemblokiran domain eksternal.
- [ ] Uji kamera QR dengan izin diberikan, ditolak, dan dicabut.
- [ ] Uji izin lokasi saat aplikasi terbuka, termasuk lokasi perkiraan.
- [ ] Uji tampilan saat jaringan terputus dan tersambung kembali.
- [ ] Pastikan tidak ada kredensial atau koordinat dalam log.
- [ ] Pastikan tidak ada pelaporan lokasi tanpa persetujuan.

## Batasan
GPS latar belakang belum tersedia. API hanya menyimpan posisi terakhir, bukan riwayat batch. Jangan mengirim ulang posisi lama sebagai posisi terkini.

## Release
Selesaikan pengujian perangkat, kunci versi dependensi, dan siapkan signing release dengan kunci milik pengelola. Jangan commit keystore, password, atau token. Verifikasi tanda tangan APK sebelum distribusi. Jangan gunakan APK debug untuk produksi.
