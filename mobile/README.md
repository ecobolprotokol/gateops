# GateOps Android
Aplikasi Android WebView untuk https://yonzipur.vercel.app/. Backend Vercel dan Neon tetap terpisah. APK debug hanya untuk pengujian.

## Fitur native
- **GPS latar belakang:** Foreground service (`GpsForegroundService`) melacak lokasi GPS terus-menerus saat personel status DI LUAR, bahkan ketika aplikasi di-background atau layar mati.
- **Konektivitas jaringan:** `BroadcastReceiver` memantau perubahan koneksi Wi-Fi/seluler, memuat ulang halaman saat jaringan kembali, dan memberi tahu halaman web melalui `window.onNetworkStatusChanged`.
- **Penghentian GPS saat logout:** Saat pengguna logout (sidebar, mobile topbar, atau halaman Pengaturan), layanan GPS foreground dihentikan sebelum sesi diakhiri agar lokasi tidak dilacak setelah keluar.
- **Izin kamera & lokasi:** Diperbolehkan hanya untuk origin `yonzipur.vercel.app` melalui HTTPS.

## Optimasi Android
- **Splash screen:** Capacitor men-generate `splash.png` untuk semua densitas dengan latar `#f4f6f5`; tampil saat WebView memuat halaman (navigasi terasa instant).
- **WebView cache:** `WebSettings.LOAD_DEFAULT` diaktifkan untuk cache HTTP dan muatan lebih cepat pada kunjungan berikutnya.
- **WebView tampilan:** Pinch zoom dan kontrol zoom dinonaktifkan; `setUseWideViewPort` + `setLoadWithOverviewMode` sehingga konten web skala ke lebar layar tanpa scroll horizontal.
- **Layar penuh (immersive):** `enterFullscreen()` / `exitFullscreen()` diekspos via `window.GateOpsAndroid` untuk menyembunyikan sistem bar saat memindai QR, gunakan layar maksimal.
- **Orientasi terkunci:** `android:screenOrientation="portrait"` sehingga aplikasi selalu portrait (mobile-first).
- **Keyboard:** `android:windowSoftInputMode="adjustResize"` menyesuaikan tata letak saat keyboard muncul.
- **Rendering:** `android:hardwareAccelerated="true"` untuk rendering WebView yang halus.
- **Layar tetap menyala:** `FLAG_KEEP_SCREEN_ON` sehingga layar tidak padam saat pengguna memindai QR di lapangan.
- **Status bar:** Warna status bar dan navigation bar disesuaikan dengan tema aplikasi (`#f4f6f5`).
- **Jaringan aman:** `network_security_config.xml` memblokir cleartext traffic; hanya HTTPS ke `yonzipur.vercel.app` yang diizinkan.
- **ProGuard/R8:** `proguard-rules.pro` untuk release build (shrink, obfuscate, optimize).
- **Nama APK:** `archivesBaseName = "gateops"` sehingga berkas hasil build adalah `gateops-debug.apk`.

## Build lokal
Node.js 22, JDK 21, Android SDK 35. Sumber utama build adalah workflow
`.github/workflows/android-build.yml`, yang memanggil `node scripts/prepare-android.mjs`
(setelah `npx cap add android` / `npx cap sync android`). Skrip yang sama dipakai
lokal agar build identik dengan CI: menyalin `native/MainActivity.java` dan
`native/GpsForegroundService.java`, memastikan dependensi AndroidX
(`androidx.core:core-ktx`, `androidx.appcompat:appcompat`), menginjeksi izin
(`ACCESS_BACKGROUND_LOCATION`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`,
`ACCESS_NETWORK_STATE`, `WAKE_LOCK`, `CAMERA`), fitur kamera non-wajib, deklarasi
service `GpsForegroundService` (foregroundServiceType=location), sumber daya splash
screen, konfigurasi keamanan jaringan, dan aturan ProGuard ke manifest/build.gradle
yang dihasilkan Capacitor. Skrip idempoten: dijalankan berkali-kali tidak menghasilkan duplikat.

```bash
cd mobile
npm install
npx cap add android        # sekali, untuk generate proyek android
npx cap sync android
npm run android:prepare    # salin sumber native + injeksi izin/service/sumber daya
cd android && ./gradlew assembleDebug
```

## Struktur file native
- `mobile/native/MainActivity.java` — WebView activity dengan JavaScript interface `GateOpsAndroid`, pengelolaan izin kamera/lokasi, pemantau konektivitas, WebView cache, mode layar penuh (immersive/fullscreen) untuk pemindaian QR, pengaturan orientasi portrait, WebView tampilan (zoom disabled, wide viewport), layar tetap menyala, dan pengelolaan foreground service.
- `mobile/native/GpsForegroundService.java` — Foreground service GPS berjalan di latar belakang (location type) yang menyebarkan lokasi ke WebView dan memakai provider GPS dengan fallback jaringan.
- `mobile/scripts/prepare-android.mjs` — Skrip siapkan proyek Android (idempoten, dipakai lokal dan CI).
- `mobile/resources/android/` — Sumber daya native (drawable, values, xml, proguard-rules.pro).

## Checklist pengujian perangkat
- [ ] Instal APK debug dan buka halaman resmi.
- [ ] Login, tutup dan buka kembali aplikasi, lalu logout.
- [ ] Uji navigasi kembali dan pemblokiran domain eksternal.
- [ ] Uji kamera QR dengan izin diberikan, ditolak, dan dicabut.
- [ ] Uji izin lokasi saat aplikasi terbuka, termasuk lokasi perkiraan.
- [ ] Uji tampilan saat jaringan terputus dan tersambung kembali.
- [ ] Uji GPS latar belakang: buka aplikasi, scan keluar, tekan tombol home, buka kembali setelah beberapa menit, periksa lokasi masih diperbarui.
- [ ] Uji mode layar penuh (immersive): buka halaman scan, verifikasi sistem bar disembunyikan saat memindai QR.
- [ ] Uji orientasi: putar perangkat, verifikasi layar tetap portrait tidak berganti ke landscape.
- [ ] Pastikan tidak ada kredensial atau koordinat dalam log.
- [ ] Pastikan tidak ada pelaporan lokasi tanpa persetujuan.

## Release & update APK secara mulus

Untuk APK baru bisa memperbarui APK yang sudah terinstal tanpa konflik/install ulang, diperlukan tiga hal:
1. **Paket aplikasi sama** (`com.gateops.mobile`) — sudah tetap.
2. **Sertifikat signing sama** — setiap rilis harus ditandatangani dengan keystore yang sama. Android menolak update yang ditandatangani dengan sertifikat berbeda.
3. **versionCode naik** — setiap rilis harus memiliki `versionCode` lebih tinggi dari versi yang terpasang.

### Menghasilkan keystore release (satu kali)
```bash
keytool -genkeypair -v -keystore release-keystore.jks -alias gateops -keyalg RSA -keysize 2048 -validity 10000
```
Simpan `release-keystore.jks` di luar repositori (jangan commit). Isi `release-keystore.properties` (salin dari `release-keystore.properties.example`) dengan path dan password yang sesuai.

### Build release APK
```bash
cd mobile
cp release-keystore.properties.example release-keystore.properties
# edit release-keystore.properties sesuai keystore yang dihasilkan
./gradlew assembleRelease -PAPP_VERSION_CODE=2 -PAPP_VERSION_NAME="1.1"
```
Hasil: `mobile/android/app/build/outputs/apk/release/gateops-release.apk`

### Memperbarui APK lama dengan APK baru
- Pastikan APK baru ditandatangani dengan **keystore yang sama** seperti APK lama.
- Pastikan `-PAPP_VERSION_CODE` lebih besar dari versi terpasang.
- Instal APK baru di atas versi lama (`adb install -r gateops-release.apk`); data dan sesi pengguna dipertahankan.

Jangan commit keystore, password, atau token. APK debug (`assembleDebug`) menggunakan debug keystore per-mesin dan **tidak cocok** untuk update rilis — gunakan hanya untuk pengujian.

## Passkey Android WebView

Android WebView memakai Android Credential Manager melalui AndroidX WebKit (WebAuthn WebView support). Kode mengaktifkan fitur ini hanya jika WebView provider perangkat mendukung `WEB_AUTHENTICATION`; pada perangkat lama tombol Passkey akan tetap memerlukan Chrome/PWA.

**Wajib sebelum Passkey dapat dipakai di APK:**
1. Gunakan sertifikat signing release yang sama untuk semua pembaruan APK.
2. Ambil SHA-256 fingerprint sertifikat APK release (format `AA:BB:...`) dari ringkasan job GitHub Actions **Android release APK**; workflow release sekarang menampilkan fingerprint signing di Step Summary.
3. Tambahkan fingerprint tersebut ke environment Vercel `PASSKEY_ANDROID_CERT_SHA256`. Jika ada beberapa sertifikat (misalnya key lama dan key baru saat rotasi), pisahkan dengan koma.
4. Pastikan `PASSKEY_ORIGIN=https://yonzipur.vercel.app`.
5. Verifikasi `https://yonzipur.vercel.app/.well-known/assetlinks.json` menampilkan package `com.gateops.mobile` dan fingerprint release yang tepat.

Server akan menerima origin WebAuthn Android hanya jika hash sertifikatnya tercantum di `PASSKEY_ANDROID_CERT_SHA256`. Jangan memasukkan fingerprint debug/sertifikat yang tidak dipercaya ke konfigurasi produksi. Passkey yang dibuat di Chrome/PWA dan APK akan berbagi RP ID yang sama setelah Digital Asset Links terpasang.
