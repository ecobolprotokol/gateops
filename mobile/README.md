# GateOps Android
Aplikasi Android WebView untuk https://yonzipur.vercel.app/. Backend Vercel dan Neon tetap terpisah. APK debug hanya untuk pengujian.

## Fitur native
- **GPS latar belakang:** Foreground service (`GpsForegroundService`) melacak lokasi GPS terus-menerus saat personel status DI LUAR, bahkan ketika aplikasi di-background atau layar mati.
- **Konektivitas jaringan:** `BroadcastReceiver` memantau perubahan koneksi Wi-Fi/seluler, memuat ulang halaman saat jaringan kembali, dan memberi tahu halaman web melalui `window.onNetworkStatusChanged`.
- **Penghentian GPS saat logout:** Saat pengguna logout (sidebar, mobile topbar, atau halaman Pengaturan), layanan GPS foreground dihentikan sebelum sesi diakhiri agar lokasi tidak dilacak setelah keluar.
- **Izin kamera & lokasi:** Diperbolehkan hanya untuk origin `yonzipur.vercel.app` melalui HTTPS.

## Build lokal
Node.js 22, JDK 21, Android SDK 35. Sumber utama build adalah workflow
`.github/workflows/android-build.yml`, yang memanggil `node scripts/prepare-android.mjs`
(setelah `npx cap add android` / `npx cap sync android`). Skrip yang sama dipakai
lokal agar build identik dengan CI: menyalin `native/MainActivity.java` dan
`native/GpsForegroundService.java`, memastikan dependensi AndroidX
(`androidx.core:core-ktx`, `androidx.appcompat:appcompat`), dan menginjeksi izin
(`ACCESS_BACKGROUND_LOCATION`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`,
`ACCESS_NETWORK_STATE`, `WAKE_LOCK`, `CAMERA`), fitur kamera non-wajib, serta
deklarasi service `GpsForegroundService` (foregroundServiceType=location) ke
manifest yang dihasilkan Capacitor. Skrip idempoten: dijalankan berkali-kali
tidak menghasilkan duplikat.

```bash
cd mobile
npm install
npx cap add android        # sekali, untuk generate proyek android
npx cap sync android
npm run android:prepare    # salin sumber native + injeksi izin/service
cd android && ./gradlew assembleDebug
```

## Struktur file native
- `mobile/native/MainActivity.java` — WebView activity dengan JavaScript interface `GateOpsAndroid`, pengelolaan izin kamera/lokasi, pemantau konektivitas, dan pengelolaan foreground service.
- `mobile/native/GpsForegroundService.java` — Foreground service GPS berjalan di latar belakang (location type) yang menyebarkan lokasi ke WebView dan memakai provider GPS dengan fallback jaringan.

## Checklist pengujian perangkat
- [ ] Instal APK debug dan buka halaman resmi.
- [ ] Login, tutup dan buka kembali aplikasi, lalu logout.
- [ ] Uji navigasi kembali dan pemblokiran domain eksternal.
- [ ] Uji kamera QR dengan izin diberikan, ditolak, dan dicabut.
- [ ] Uji izin lokasi saat aplikasi terbuka, termasuk lokasi perkiraan.
- [ ] Uji tampilan saat jaringan terputus dan tersambung kembali.
- [ ] Uji GPS latar belakang: buka aplikasi, scan keluar, tekan tombol home, buka kembali setelah beberapa menit, periksa lokasi masih diperbarui.
- [ ] Pastikan tidak ada kredensial atau koordinat dalam log.
- [ ] Pastikan tidak ada pelaporan lokasi tanpa persetujuan.

## Release
Selesaikan pengujian perangkat, kunci versi dependensi, dan siapkan signing release dengan kunci milik pengelola. Jangan commit keystore, password, atau token. Verifikasi tanda tangan APK sebelum distribusi. Jangan gunakan APK debug untuk produksi.
