# GateOps Android
Workspace Capacitor terpisah dari Next.js. Saat ini hanya shell lokal, belum untuk produksi.
 
## Build lokal
Gunakan Node.js 22, JDK 21 dan Android SDK yang sesuai Capacitor 7.
```sh
cd mobile
npm install
npm run android:init
npm run android:sync
npm run android:open
```
Build debug melalui Android Studio. Jangan gunakan APK debug untuk distribusi produksi.

## Integrasi berikutnya
- Tentukan origin HTTPS GateOps dan integrasi autentikasi yang aman.
- Gunakan API GPS yang sudah ada, dengan sesi pengguna dan validasi aktivitas DI LUAR.
- Pelacakan harus terlihat oleh pengguna, dengan persetujuan, notifikasi persisten dan kontrol berhenti.
- Jangan menyimpan kredensial atau koordinat di log.
- Uji logout, aktivitas kembali, izin dicabut, layar mati dan jaringan terputus.
- API saat ini menyimpan posisi terakhir, bukan riwayat batch. Jangan mengirim ulang posisi lama sebagai posisi terkini.
- Tambahkan lockfile, proyek Android native, pengujian dan signing sebelum rilis.
