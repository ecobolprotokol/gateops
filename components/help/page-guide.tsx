"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { BookOpen, CheckCircle2, Info, Lightbulb, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

type GuideSection = { title: string; items: string[] };
type Guide = { title: string; intro: string; sections: GuideSection[]; note?: string; warning?: string };

const guides: Record<string, Guide> = {
  "/komando": {
    title: "Dashboard Komando",
    intro: "Halaman ringkasan untuk melihat kondisi operasional GateOps dalam satu tampilan. Gunakan halaman ini untuk memantau gambaran umum, bukan sebagai pengganti pemeriksaan detail pada masing-masing menu.",
    sections: [
      { title: "Memahami ringkasan", items: ["Kartu statistik menampilkan jumlah atau kondisi data sesuai periode dan kategori yang ditentukan aplikasi.", "Perhatikan label pada setiap kartu sebelum menyimpulkan angka; angka Personel dan Keluarga merupakan kelompok yang berbeda.", "Jika tersedia grafik atau daftar aktivitas, gunakan sebagai petunjuk awal untuk menentukan data yang perlu diperiksa lebih lanjut."] },
      { title: "Alur penggunaan", items: ["Masuk ke Dashboard Komando setelah login.", "Periksa ringkasan kehadiran dan aktivitas terbaru.", "Jika menemukan kondisi yang perlu ditindaklanjuti, buka menu Data Personel, Data Keluarga, GPS Tracking, atau Riwayat dan Laporan.", "Gunakan tombol muat ulang browser jika data tampak belum berubah; pastikan koneksi internet tersedia."] },
      { title: "Hal yang perlu diperhatikan", items: ["Dashboard menampilkan ringkasan dari data yang tercatat di sistem.", "Status GPS tidak selalu berarti posisi perangkat bergerak secara real-time; pembaruan bergantung pada izin lokasi, koneksi, dan kondisi perangkat."] },
    ],
    note: "Untuk pemeriksaan atau tindak lanjut, buka halaman sumber datanya agar informasi lengkap dapat diperiksa."
  },
  "/beranda": {
    title: "Beranda Personel/Keluarga",
    intro: "Beranda memperlihatkan status kehadiran akun yang sedang digunakan, pintasan pencatatan keluar-masuk, dan aktivitas terbaru.",
    sections: [
      { title: "Membaca status kehadiran", items: ["DI DALAM berarti belum ada aktivitas keluar yang masih terbuka.", "DI LUAR berarti akun sedang memiliki aktivitas keluar yang belum ditutup dengan pencatatan kembali.", "Saat DI LUAR, periksa tujuan, keperluan, gate, waktu keluar, dan durasi yang ditampilkan."] },
      { title: "Mencatat keluar dan kembali", items: ["Tekan Scan QR untuk Keluar ketika akan meninggalkan area.", "Izinkan akses kamera jika browser meminta izin, lalu arahkan kamera ke QR Gate yang berlaku.", "Isi informasi perjalanan yang diminta, seperti tujuan dan keperluan, kemudian periksa kembali sebelum mengirim.", "Saat kembali, lakukan pemindaian QR sesuai alur kembali yang ditampilkan aplikasi.", "Pastikan status di Beranda berubah setelah transaksi berhasil."] },
      { title: "Aktivitas terbaru", items: ["Daftar ini membantu melihat beberapa transaksi terakhir.", "Buka Riwayat Saya untuk melihat catatan yang lebih lengkap.", "Jika transaksi tidak muncul, periksa koneksi dan muat ulang halaman sebelum mencoba lagi agar tidak membuat pencatatan ganda."] },
      { title: "GPS saat berada di luar", items: ["Untuk Personel, browser dapat meminta izin lokasi ketika status DI LUAR.", "Aktifkan layanan lokasi perangkat dan izinkan lokasi untuk situs GateOps.", "Jaga browser tetap berjalan dan perangkat terhubung internet agar pembaruan dapat dikirim.", "GPS browser dapat berhenti memperbarui ketika browser ditutup, perangkat terkunci, atau sistem operasi membatasi aktivitas latar belakang."] },
    ],
    note: "Beranda menampilkan status akun yang sedang login. Jangan menggunakan akun orang lain untuk mencatat aktivitas."
  },
  "/personel": {
    title: "Data Personel",
    intro: "Halaman administrasi untuk mencari, melihat, dan mengelola data Personel yang tercatat di GateOps.",
    sections: [
      { title: "Mencari dan menyaring data", items: ["Gunakan kolom pencarian untuk menemukan Personel berdasarkan nama atau NRP.", "Gunakan filter status yang tersedia untuk mempersempit daftar.", "Periksa jumlah data yang ditampilkan agar mengetahui apakah filter sedang aktif.", "Pada layar ponsel, data disajikan sebagai kartu; pada layar besar, data dapat disajikan sebagai tabel."] },
      { title: "Melihat dan mengubah data", items: ["Pilih Detail untuk memeriksa identitas dan informasi Personel.", "Pilih Ubah untuk memperbarui data yang memang menjadi kewenangan Anda.", "Periksa NRP dan ejaan nama sebelum menyimpan perubahan.", "Jika tersedia tombol tambah atau impor, ikuti format dan kolom wajib yang ditampilkan pada formulir."] },
      { title: "Ketelitian administrasi", items: ["Hindari membuat data ganda untuk Personel yang sama.", "Pastikan NRP sesuai data administrasi resmi.", "Perubahan data identitas dapat memengaruhi pencarian, keterkaitan akun, dan laporan."] },
    ],
    note: "Hak untuk menambah, mengubah, atau menghapus data mengikuti role akun yang sedang digunakan."
  },
  "/gps": {
    title: "GPS Tracking",
    intro: "Halaman ini membantu petugas memantau titik lokasi terakhir yang dikirim akun Personel atau Keluarga ketika tercatat sedang berada di luar.",
    sections: [
      { title: "Memilih kelompok yang dipantau", items: ["Pilih Personel atau Keluarga melalui tombol kategori.", "Angka ringkasan dan daftar akan mengikuti kategori yang sedang dipilih.", "Daftar hanya memuat akun yang memenuhi kondisi pemantauan GPS sesuai data sistem."] },
      { title: "Memahami ringkasan dan status", items: ["Dipantau menunjukkan jumlah akun dalam kelompok terpilih yang sedang berada di luar.", "GPS aktif berarti sistem menerima pembaruan lokasi dalam rentang waktu aktif yang ditetapkan aplikasi.", "OFFLINE berarti lokasi tidak diperbarui dalam rentang waktu yang ditetapkan atau izin lokasi tidak tersedia.", "TIDAK AKTIF berarti belum ada lokasi yang berhasil dikirim untuk aktivitas tersebut.", "Koordinat kosong berarti belum ada titik lokasi yang dapat ditampilkan."] },
      { title: "Menggunakan peta dan daftar", items: ["Peta menampilkan titik koordinat yang berhasil diterima.", "Pilih penanda pada peta jika ingin melihat informasi yang tersedia untuk titik tersebut.", "Daftar di samping peta membantu mencari nama, NRP, status, gate, tujuan, dan keperluan.", "Bagian Detail GPS menampilkan koordinat dan waktu pembaruan terakhir untuk pemeriksaan lebih teliti."] },
      { title: "Jika lokasi tidak muncul atau tidak berubah", items: ["Pastikan akun yang dipantau benar-benar sedang DI LUAR.", "Pastikan perangkat mengaktifkan layanan lokasi dan izin lokasi browser.", "Pastikan perangkat memiliki koneksi internet dan halaman GateOps masih berjalan.", "Minta pengguna membuka kembali Beranda agar browser mencoba mengirim lokasi terbaru.", "Perlu diingat: GPS berbasis browser bukan pelacakan latar belakang yang dijamin ketika browser ditutup atau perangkat terkunci."] },
    ],
    warning: "Jangan menyimpulkan seseorang berada di tempat tertentu hanya dari status OFFLINE atau koordinat lama. Periksa waktu pembaruan terakhir dan konfirmasi melalui prosedur satuan."
  },
  "/riwayat": {
    title: "Riwayat dan Laporan Keluar-Masuk",
    intro: "Halaman ini digunakan untuk menelusuri catatan aktivitas keluar dan kembali yang telah tersimpan.",
    sections: [
      { title: "Menelusuri riwayat", items: ["Gunakan pencarian untuk menemukan nama atau identitas yang relevan jika tersedia.", "Atur filter tanggal, jenis aktivitas, atau status sesuai kebutuhan.", "Periksa rentang tanggal sebelum membaca hasil agar tidak salah mengambil periode.", "Pilih salah satu baris atau kartu untuk membuka detail aktivitas apabila tersedia."] },
      { title: "Membaca detail aktivitas", items: ["Periksa nama dan identitas akun yang melakukan transaksi.", "Periksa jenis transaksi: keluar atau kembali.", "Periksa waktu, gate, tujuan, dan keperluan yang tercatat.", "Jika tersedia durasi, nilai tersebut dihitung dari waktu keluar hingga pencatatan kembali."] },
      { title: "Pemeriksaan data", items: ["Gunakan filter yang sama ketika membandingkan laporan.", "Jika data tidak ditemukan, hapus filter yang terlalu spesifik dan coba kembali.", "Riwayat merupakan catatan sistem; koreksi data harus mengikuti kewenangan dan prosedur administrasi."] },
    ],
    note: "Periksa detail transaksi sebelum menggunakan informasi sebagai bahan laporan."
  },
  "/keluar-masuk/scan": {
    title: "Scan QR Keluar-Masuk",
    intro: "Halaman pemindaian QR digunakan untuk mencatat transaksi pada Gate yang telah disiapkan oleh administrator.",
    sections: [
      { title: "Persiapan pemindaian", items: ["Pastikan Anda login menggunakan akun sendiri.", "Pastikan QR yang dipindai merupakan QR Gate resmi dan masih berlaku.", "Izinkan akses kamera pada browser ketika diminta.", "Arahkan kamera hingga kode QR terbaca jelas; atur jarak dan pencahayaan bila diperlukan."] },
      { title: "Mencatat keluar", items: ["Pindai QR Gate ketika akan keluar.", "Pastikan formulir menunjukkan transaksi keluar.", "Isi tujuan dan keperluan dengan informasi yang benar dan ringkas.", "Periksa data lalu kirim transaksi satu kali.", "Kembali ke Beranda dan pastikan status berubah menjadi DI LUAR."] },
      { title: "Mencatat kembali", items: ["Ketika kembali, pindai QR Gate sesuai petunjuk aplikasi.", "Pastikan aplikasi mengenali transaksi yang masih terbuka.", "Kirim pencatatan kembali dan periksa status Beranda berubah menjadi DI DALAM.", "Jika status belum berubah, jangan mengirim berulang kali; periksa Riwayat atau hubungi admin."] },
      { title: "Mengatasi kendala kamera/QR", items: ["Pastikan izin kamera untuk situs tidak diblokir.", "Gunakan browser yang mendukung akses kamera dan koneksi HTTPS.", "Bersihkan lensa kamera dan pastikan QR tidak terpotong atau silau.", "Jika kamera tidak dapat digunakan, minta bantuan petugas sesuai prosedur yang berlaku."] },
    ],
    warning: "Jangan membagikan QR Gate yang bersifat terbatas kepada pihak yang tidak berwenang."
  },
  "/keluar-masuk/riwayat": {
    title: "Riwayat Aktivitas Saya",
    intro: "Halaman ini menampilkan catatan keluar-masuk milik akun yang sedang login.",
    sections: [
      { title: "Melihat catatan", items: ["Periksa tanggal dan waktu setiap transaksi.", "Bedakan transaksi Keluar dan Kembali melalui label jenis aktivitas.", "Periksa gate, tujuan, dan keperluan pada transaksi keluar.", "Jika tersedia, durasi menunjukkan waktu sejak keluar hingga kembali."] },
      { title: "Mencari transaksi", items: ["Gunakan filter tanggal atau pencarian yang tersedia.", "Pastikan filter tidak membatasi hasil secara tidak sengaja.", "Buka detail transaksi bila perlu memeriksa informasi lebih lengkap."] },
      { title: "Jika catatan tidak sesuai", items: ["Muat ulang halaman dan periksa koneksi.", "Pastikan Anda sedang menggunakan akun yang benar.", "Laporkan transaksi yang tidak sesuai kepada admin dengan menyebutkan tanggal dan perkiraan waktu."] },
    ],
    note: "Pengguna hanya dapat melihat riwayat sesuai cakupan akses akunnya."
  },
  "/keluarga": {
    title: "Beranda Keluarga",
    intro: "Halaman Keluarga digunakan oleh pemilik akun Keluarga untuk melihat status dan menjalankan pencatatan aktivitas sesuai fitur yang tersedia.",
    sections: [
      { title: "Memeriksa akun dan status", items: ["Pastikan akun yang digunakan merupakan akun pribadi yang telah terhubung dan disetujui sesuai prosedur.", "Periksa status kehadiran sebelum melakukan transaksi baru.", "Gunakan menu Riwayat untuk memeriksa catatan aktivitas sebelumnya."] },
      { title: "Pencatatan keluar dan kembali", items: ["Ikuti tombol atau instruksi transaksi yang ditampilkan pada halaman.", "Pindai QR Gate resmi ketika aplikasi meminta pemindaian.", "Isi informasi yang diminta secara benar.", "Periksa perubahan status setelah transaksi berhasil."] },
      { title: "Kendala umum", items: ["Jika akun belum disetujui atau belum terhubung, hubungi admin untuk pemeriksaan.", "Jika QR tidak terbaca, periksa izin kamera, pencahayaan, dan koneksi.", "Jika status tidak berubah, periksa riwayat sebelum mencoba transaksi lagi."] },
    ],
    note: "Fitur GPS pemantauan pada aplikasi ini ditujukan untuk Personel; jangan menganggap akun Keluarga memiliki fungsi GPS yang sama."
  },
  "/keluarga/verifikasi": {
    title: "Verifikasi Keluarga",
    intro: "Menu ini digunakan petugas berwenang untuk memeriksa permohonan keterkaitan akun Keluarga dengan Personel sebelum memberikan persetujuan.",
    sections: [
      { title: "Memeriksa permohonan", items: ["Buka daftar permohonan yang menunggu verifikasi.", "Periksa identitas pemohon dan data Personel yang diminta untuk ditautkan.", "Cocokkan NRP, nama, dan informasi pendukung dengan data administrasi yang sah.", "Pastikan permohonan tidak merupakan duplikasi atau salah sasaran."] },
      { title: "Mengambil keputusan", items: ["Setujui hanya jika identitas dan hubungan data telah diverifikasi sesuai prosedur.", "Tolak permohonan yang tidak sesuai atau tidak dapat dibuktikan, dengan alasan yang jelas jika kolom alasan tersedia.", "Jangan menyetujui permohonan hanya berdasarkan kemiripan nama.", "Setelah tindakan, periksa status permohonan pada daftar."] },
      { title: "Dampak persetujuan", items: ["Persetujuan menghubungkan akun Keluarga dengan data Personel yang dipilih.", "Keterkaitan ini dapat memengaruhi tampilan dan pengelolaan data pada menu lain.", "Jika terjadi kesalahan tautan, segera laporkan dan lakukan koreksi melalui prosedur yang berwenang."] },
    ],
    warning: "Verifikasi merupakan tindakan administratif penting. Pastikan identitas dan NRP cocok sebelum menyetujui."
  },
  "/pengelolaan/keluarga": {
    title: "Data Keluarga",
    intro: "Halaman ini membantu admin memeriksa akun Keluarga, keterkaitan dengan Personel, status akun, dan informasi kehadiran yang tersedia.",
    sections: [
      { title: "Membaca daftar", items: ["Periksa nama dan identitas akun Keluarga.", "Kolom Personel terkait menunjukkan data Personel yang terhubung jika sudah ada.", "Status akun atau tautan membantu mengetahui apakah proses pendaftaran dan persetujuan telah selesai.", "Informasi kehadiran menunjukkan status aktivitas yang tercatat."] },
      { title: "Mencari dan memeriksa", items: ["Gunakan pencarian atau filter yang tersedia untuk menemukan akun.", "Buka detail jika tersedia untuk memeriksa data lebih lengkap.", "Jika akun belum terhubung, periksa menu Verifikasi Keluarga dan data permohonan."] },
      { title: "Tindak lanjut administrasi", items: ["Pastikan tautan akun mengarah ke Personel yang benar.", "Jangan mengubah atau menyetujui data tanpa pemeriksaan identitas.", "Periksa dampak perubahan pada riwayat dan akses akun."] },
    ],
    note: "Data Keluarga dan data Personel saling berkaitan. Ketelitian saat memeriksa tautan sangat penting."
  },
  "/pengelolaan/gate": {
    title: "Pengelolaan Gate dan QR",
    intro: "Halaman ini digunakan untuk mengatur titik Gate yang menjadi lokasi pemindaian QR keluar-masuk.",
    sections: [
      { title: "Mengelola Gate", items: ["Periksa nama dan status setiap Gate sebelum digunakan.", "Saat menambahkan Gate, gunakan nama yang jelas dan mudah dikenali petugas.", "Pastikan Gate yang tidak lagi digunakan dinonaktifkan sesuai prosedur jika fitur tersebut tersedia.", "Periksa kembali daftar setelah menyimpan perubahan."] },
      { title: "QR Gate", items: ["Buka detail Gate untuk melihat QR yang terkait.", "Gunakan fungsi tampilkan atau unduh untuk menyiapkan QR pada lokasi yang ditentukan.", "Sediakan QR dalam ukuran dan kualitas cetak yang memudahkan kamera membacanya.", "Lakukan uji pemindaian sebelum Gate digunakan operasional."] },
      { title: "Token dan keamanan", items: ["Token QR mentah hanya ditampilkan saat dibuat atau diterbitkan ulang sesuai mekanisme aplikasi.", "Simpan dan distribusikan QR hanya kepada petugas yang berwenang.", "Jika QR/token diterbitkan ulang, QR lama dapat menjadi tidak berlaku; ganti materi QR yang terpasang."] },
    ],
    warning: "Penerbitan ulang QR dapat membatalkan QR sebelumnya. Pastikan penggantian fisik dilakukan agar pengguna tidak memindai kode yang sudah tidak berlaku."
  },
  "/pengelolaan/pendaftaran": {
    title: "Pengaturan Pendaftaran",
    intro: "Halaman ini mengelola sarana atau tautan pendaftaran akun yang disediakan oleh GateOps.",
    sections: [
      { title: "Mengelola tautan", items: ["Periksa status tautan sebelum membagikannya.", "Gunakan fungsi buat atau aktifkan sesuai kebutuhan pendaftaran.", "Salin tautan yang dihasilkan dari aplikasi, bukan mengetik ulang secara manual.", "Nonaktifkan tautan yang sudah tidak diperlukan jika tersedia."] },
      { title: "Distribusi dan pemeriksaan", items: ["Bagikan tautan hanya kepada calon pengguna yang berhak.", "Berikan petunjuk agar pendaftar mengisi data sesuai dokumen resmi.", "Pantau hasil pendaftaran melalui menu akun atau verifikasi terkait."] },
    ],
    note: "Tautan pendaftaran bukan pengganti proses verifikasi dan persetujuan akun."
  },
  "/pengelolaan/akun": {
    title: "Pengelolaan Akun",
    intro: "Menu ini digunakan admin berwenang untuk memeriksa dan mengelola akun pengguna serta status aksesnya.",
    sections: [
      { title: "Memeriksa akun", items: ["Cari akun berdasarkan nama atau username jika tersedia.", "Periksa role, status akun, dan status persetujuan sebelum mengambil tindakan.", "Pastikan akun yang dipilih benar; periksa identitas pembeda sebelum mengubahnya."] },
      { title: "Mengelola akses", items: ["Berikan role sesuai tugas dan tanggung jawab pengguna.", "Aktifkan atau nonaktifkan akun hanya berdasarkan keputusan yang berwenang.", "Jika fitur reset password tersedia, lakukan sesuai prosedur verifikasi identitas.", "Setelah perubahan, minta pengguna mencoba login dan memastikan menu yang muncul sesuai role."] },
      { title: "Prinsip keamanan", items: ["Jangan membagikan password atau kode pemulihan.", "Hindari menggunakan satu akun secara bersama-sama.", "Jangan memberikan hak Super Admin untuk kebutuhan operasional biasa."] },
    ],
    warning: "Perubahan role dan status akun dapat mengubah kemampuan pengguna mengakses data dan tindakan di dalam sistem."
  },
  "/pengelolaan/audit": {
    title: "Audit Log",
    intro: "Audit Log merupakan catatan aktivitas administratif dan peristiwa penting yang direkam sistem untuk membantu penelusuran.",
    sections: [
      { title: "Membaca catatan", items: ["Periksa waktu kejadian, pelaku, jenis aktivitas, dan keterangan yang tersedia.", "Gunakan pencarian atau filter untuk mempersempit periode dan jenis peristiwa.", "Buka detail jika tersedia untuk memahami konteks tindakan."] },
      { title: "Menggunakan untuk pemeriksaan", items: ["Gunakan Audit Log untuk membantu menelusuri perubahan atau tindakan penting.", "Bandingkan waktu kejadian dengan riwayat transaksi bila diperlukan.", "Catat informasi relevan saat melakukan pemeriksaan internal."] },
      { title: "Batasan", items: ["Audit Log bukan pengganti dokumen administrasi resmi.", "Tidak semua aktivitas pengguna harus selalu tercatat sebagai peristiwa audit.", "Jangan menghapus atau mengubah catatan audit di luar prosedur resmi."] },
    ],
    note: "Akses Audit Log dibatasi untuk role yang memiliki kewenangan."
  },
  "/pengelolaan/reset-data": {
    title: "Reset Data Pabrik",
    intro: "Fitur ini mengembalikan data operasional GateOps ke kondisi awal dengan menghapus data tertentu dan mempertahankan akun Admin Utama sesuai mekanisme yang dijelaskan pada halaman.",
    sections: [
      { title: "Kapan digunakan", items: ["Gunakan hanya ketika satuan memang memutuskan memulai ulang data operasional.", "Jangan gunakan fitur ini untuk sekadar membersihkan satu atau beberapa transaksi.", "Jika hanya perlu memperbaiki data tertentu, gunakan menu administrasi yang sesuai."] },
      { title: "Persiapan sebelum reset", items: ["Pastikan keputusan reset telah mendapat persetujuan pejabat yang berwenang.", "Pastikan tidak ada kebutuhan mempertahankan riwayat, laporan, data GPS, tautan Keluarga, Gate, atau data pendaftaran.", "Simpan atau arsipkan data yang wajib dipertahankan melalui prosedur resmi sebelum reset.", "Pastikan akun Admin Utama yang sedang login adalah akun yang benar dan dapat digunakan kembali."] },
      { title: "Pelaksanaan", items: ["Baca seluruh daftar data yang akan dihapus pada halaman reset.", "Ketik frasa konfirmasi persis seperti yang diminta.", "Baca dan setujui konfirmasi terakhir hanya jika benar-benar yakin.", "Tunggu proses selesai dan ikuti arahan aplikasi setelah reset.", "Login kembali jika sesi berakhir, kemudian periksa akun Admin Utama dan kondisi awal aplikasi."] },
      { title: "Setelah reset", items: ["Siapkan kembali Gate dan QR yang diperlukan.", "Siapkan kembali tautan pendaftaran jika dibutuhkan.", "Buat atau daftarkan kembali akun pengguna sesuai prosedur.", "Lakukan uji coba transaksi sebelum sistem digunakan kembali."] },
    ],
    warning: "Reset menghapus data secara permanen dan tidak dapat dibatalkan dari halaman ini. Jangan menjalankannya sebagai uji coba atau tanpa persetujuan resmi."
  },
  "/pengaturan": {
    title: "Pengaturan Akun",
    intro: "Halaman pengaturan berisi informasi akun dan tindakan keamanan yang tersedia untuk pengguna yang sedang login.",
    sections: [
      { title: "Memeriksa profil", items: ["Periksa nama, username, dan role yang sedang digunakan.", "Pastikan Anda tidak sedang menggunakan akun milik orang lain.", "Jika data profil tidak sesuai, hubungi admin sesuai prosedur."] },
      { title: "Keamanan akun", items: ["Gunakan password yang kuat dan tidak digunakan bersama.", "Jangan membagikan password atau kode verifikasi kepada siapa pun.", "Keluar dari akun setelah selesai menggunakan perangkat bersama.", "Jika tersedia fungsi ubah password, ikuti instruksi dan simpan password baru secara aman."] },
      { title: "Keluar dari aplikasi", items: ["Gunakan tombol Keluar untuk mengakhiri sesi pada perangkat.", "Pastikan kembali ke halaman login setelah keluar.", "Keluar dari aplikasi tidak menghapus akun atau riwayat aktivitas."] },
    ],
    note: "Jika lupa password atau akun terkunci, hubungi admin melalui jalur resmi; jangan membuat akun pengganti tanpa arahan."
  },
  "/laporan": {
    title: "Laporan",
    intro: "Halaman laporan digunakan untuk menyusun atau melihat rekap aktivitas berdasarkan filter yang tersedia.",
    sections: [
      { title: "Menentukan cakupan laporan", items: ["Tentukan periode tanggal yang ingin diperiksa.", "Pilih kategori atau jenis data jika filter tersedia.", "Pastikan filter sudah sesuai sebelum membaca atau mengekspor hasil."] },
      { title: "Membaca dan menggunakan hasil", items: ["Periksa jumlah data dan rincian yang ditampilkan.", "Bandingkan total dengan halaman riwayat jika diperlukan.", "Gunakan fungsi unduh atau ekspor hanya setelah memastikan periode dan filter benar.", "Simpan hasil laporan sesuai tata kelola dokumen satuan."] },
    ],
    note: "Hasil laporan mengikuti data yang tercatat dan filter yang sedang aktif."
  },
};

function resolveGuide(pathname: string): Guide {
  if (guides[pathname]) return guides[pathname];
  if (pathname.startsWith("/personel/")) return {
    title: pathname.includes("/baru") ? "Tambah Personel" : pathname.includes("/impor") ? "Impor Data Personel" : "Detail dan Ubah Personel",
    intro: "Halaman ini merupakan bagian dari pengelolaan data Personel. Pastikan identitas dan NRP diperiksa sebelum menyimpan perubahan.",
    sections: [
      { title: "Langkah pemeriksaan", items: ["Periksa judul halaman untuk memastikan tindakan yang sedang dilakukan.", "Isi seluruh kolom wajib sesuai dokumen administrasi resmi.", "Pastikan NRP tidak salah ketik dan tidak terdaftar ganda.", "Periksa kembali seluruh isian sebelum menyimpan atau mengimpor data.", "Setelah selesai, kembali ke daftar Personel dan pastikan data tampil dengan benar."] },
      { title: "Jika terjadi kesalahan", items: ["Jangan mengulangi impor berkali-kali sebelum memeriksa hasil pertama.", "Catat pesan kesalahan yang ditampilkan.", "Hubungi admin yang berwenang jika data sudah terlanjur tersimpan tidak sesuai."] },
    ],
  };
  if (pathname.startsWith("/riwayat/")) return {
    title: "Detail Riwayat Aktivitas",
    intro: "Halaman ini menampilkan rincian satu catatan aktivitas keluar-masuk.",
    sections: [
      { title: "Memeriksa detail", items: ["Pastikan identitas pemilik aktivitas sesuai.", "Periksa jenis transaksi, waktu, gate, tujuan, dan keperluan.", "Bandingkan dengan catatan lain jika sedang melakukan pemeriksaan.", "Gunakan informasi ini sebagai bahan verifikasi, bukan asumsi di luar data yang tercatat."] },
    ],
  };
  if (pathname === "/riwayat") return {
    title: "Riwayat Aktivitas",
    intro: "Halaman ini digunakan admin dan Komandan untuk menelusuri transaksi keluar-masuk Personel berdasarkan periode, identitas, Gate, tujuan, dan status transaksi.",
    sections: [
      { title: "Mengatur filter", items: ["Tanggal Mulai dan Tanggal Akhir membatasi waktu transaksi yang ditampilkan. Gunakan rentang tanggal yang mencakup waktu kejadian.", "Nama mencari berdasarkan nama Personel.", "NRP mencari berdasarkan nomor registrasi Personel. Masukkan angka sesuai data administrasi.", "Gate membatasi hasil berdasarkan Gate yang dipilih. Pilih Semua Gate jika ingin melihat seluruh lokasi.", "Tujuan mencari transaksi berdasarkan tujuan yang diisi ketika Personel keluar.", "Status Semua menampilkan transaksi aktif maupun selesai; AKTIF berarti aktivitas keluar belum memiliki catatan kembali; SELESAI berarti aktivitas sudah ditutup dengan pencatatan kembali.", "Reset Filter mengembalikan filter ke kondisi awal. Hasil ditampilkan dalam halaman, maksimal 25 catatan per halaman."] },
      { title: "Membaca tabel hasil", items: ["Personel menunjukkan identitas pemilik transaksi.", "Gate Keluar adalah lokasi QR saat transaksi keluar dicatat.", "Gate Kembali adalah lokasi QR saat transaksi kembali dicatat; tanda strip berarti belum ada catatan kembali.", "Waktu Keluar dan Waktu Kembali menunjukkan waktu transaksi masing-masing.", "Tujuan / Keperluan berasal dari isian saat Personel mencatat keluar.", "Durasi menunjukkan lama waktu antara keluar dan kembali jika transaksi sudah selesai.", "Pilih baris atau tautan detail untuk membuka informasi satu transaksi."] },
      { title: "Menindaklanjuti transaksi", items: ["Periksa transaksi AKTIF yang belum kembali sesuai prosedur pengawasan.", "Jika data tampak tidak sesuai, buka detail transaksi dan catat identitas serta waktu sebelum melapor.", "Jangan mengubah kesimpulan hanya berdasarkan tujuan yang diisi pengguna; gunakan prosedur konfirmasi satuan."] },
    ],
    note: "Filter diterapkan melalui parameter halaman. Jika hasil kosong, longgarkan satu per satu filter dan periksa rentang tanggal."
  };
  if (pathname === "/pengelolaan/akun/baru") return {
    title: "Tambah Akun Admin atau Komandan",
    intro: "Formulir ini membuat akun dengan role Super Admin atau Komandan. Pembuatan akun memberikan identitas login baru sehingga data harus diperiksa sebelum disimpan.",
    sections: [
      { title: "Mengisi identitas", items: ["Nama wajib diisi dengan nama lengkap, minimal 3 dan maksimal 100 karakter.", "Username wajib diawali huruf kecil dan hanya boleh berisi huruf kecil, angka, titik, atau garis bawah; panjang 3–32 karakter. Pilih username yang mudah dikenali dan tidak duplikat.", "Password wajib diisi. Jangan menggunakan password yang sama dengan akun lain dan sampaikan kepada pemilik akun melalui cara yang aman.", "Role menentukan kewenangan. Super Admin memiliki kewenangan administratif tertinggi; Komandan menggunakan menu pemantauan. Berikan Super Admin hanya jika benar-benar diperlukan.", "Jika role Komandan dipilih, NRP wajib berupa 6–12 digit angka. Pangkat dan Jabatan dapat diisi sesuai data resmi."] },
      { title: "Validasi dan penyimpanan", items: ["Pesan di bawah kolom menunjukkan kesalahan format atau kolom wajib yang belum benar.", "Periksa kembali nama, username, role, dan NRP sebelum menekan Buat akun.", "Saat tombol menunjukkan Menyimpan..., tunggu hingga proses selesai dan jangan menekan berulang kali.", "Jika muncul pesan kesalahan, baca keterangannya. Jika koneksi terputus, periksa daftar akun terlebih dahulu sebelum mencoba membuat ulang."] },
      { title: "Setelah akun dibuat", items: ["Aplikasi kembali ke daftar akun setelah proses berhasil.", "Cari username yang baru dibuat dan buka Detail untuk memeriksa role serta statusnya.", "Berikan informasi login kepada pemilik akun melalui saluran aman dan minta pemilik segera mengganti password bila diperlukan."] },
    ],
    warning: "Jangan membuat akun Super Admin untuk penggunaan bersama. Setiap pengguna harus memakai akun sendiri."
  };
  if (pathname.startsWith("/pengelolaan/akun/") && pathname.endsWith("/edit")) return {
    title: "Ubah Data Akun",
    intro: "Formulir ini memperbarui identitas akun yang sudah ada. Perubahan yang disimpan berlaku pada akun yang dipilih.",
    sections: [
      { title: "Kolom yang dapat diubah", items: ["Nama adalah nama tampilan pemilik akun; isi minimal 3 dan maksimal 100 karakter.", "Username adalah identitas untuk login. Format yang diterima diawali huruf kecil, diikuti huruf kecil, angka, titik, atau garis bawah, dengan panjang 3–32 karakter.", "Untuk akun Komandan, Pangkat dan Jabatan dapat diperbarui sesuai data administrasi. Kolom ini tidak ditampilkan untuk semua role.", "Role akun ditampilkan sebagai informasi; perubahan role tidak dilakukan melalui formulir ubah data ini."] },
      { title: "Menyimpan perubahan", items: ["Periksa bahwa akun yang sedang diubah adalah akun yang benar.", "Ubah hanya kolom yang perlu diperbaiki.", "Jika tidak ada perubahan, aplikasi akan memberi tahu bahwa tidak ada perubahan untuk disimpan.", "Tekan Simpan/Perbarui sesuai tombol yang tersedia, tunggu hasilnya, lalu periksa daftar akun."] },
      { title: "Dampak perubahan username", items: ["Pemilik akun harus menggunakan username terbaru pada login berikutnya.", "Sampaikan perubahan kepada pemilik akun secara aman.", "Jangan mengirimkan password melalui catatan audit atau pesan grup umum."] },
    ],
    warning: "Perubahan identitas akun harus berdasarkan data yang sah. Jangan mengubah username akun orang lain tanpa koordinasi."
  };
  if (pathname.startsWith("/pengelolaan/akun/") && !pathname.endsWith("/edit")) return {
    title: "Detail Akun",
    intro: "Halaman ini menampilkan identitas, role, status, informasi sistem, dan tindakan administratif untuk satu akun.",
    sections: [
      { title: "Membaca informasi akun", items: ["Identitas menampilkan nama dan username pemilik akun.", "Badge role menunjukkan tingkat kewenangan akun, misalnya SUPER ADMIN atau KOMANDAN.", "Badge status AKTIF menunjukkan akun diizinkan login; NONAKTIF menunjukkan akses akun dinonaktifkan.", "NRP, Pangkat, dan Jabatan ditampilkan jika tersedia.", "Informasi Sistem menunjukkan ID akun, waktu dibuat, waktu diperbarui, serta penanda wajib ganti password bila berlaku."] },
      { title: "Menggunakan tindakan", items: ["Ubah Data membuka formulir untuk memperbarui nama, username, dan data yang tersedia.", "Nonaktifkan Akun menghentikan akses login akun yang dipilih. Gunakan hanya setelah ada keputusan yang berwenang.", "Aktifkan Akun mengembalikan akses akun yang sebelumnya nonaktif.", "Reset Password (jika tersedia di bagian tindakan) digunakan ketika pemilik akun perlu membuat password baru; pastikan identitas pemohon diverifikasi."] },
      { title: "Pembatasan penting", items: ["Akun yang sedang digunakan tidak menampilkan tindakan tertentu untuk mencegah pengguna mengunci atau mengubah akses dirinya sendiri.", "Sebelum menonaktifkan akun, pastikan ada admin lain yang berwenang untuk melanjutkan administrasi.", "Setelah tindakan, kembali ke daftar akun dan pastikan status sudah sesuai."] },
    ],
    warning: "Jangan menonaktifkan satu-satunya akun Super Admin aktif. Pastikan selalu ada akun administrator yang sah untuk mengelola sistem."
  };
  if (pathname === "/pengelolaan/gate/baru") return {
    title: "Tambah Gate",
    intro: "Formulir ini mendaftarkan titik Gate baru beserta QR yang akan digunakan untuk pencatatan keluar-masuk.",
    sections: [
      { title: "Mengisi data Gate", items: ["Nama Gate wajib diisi dan sebaiknya menggunakan nama lokasi yang mudah dikenali petugas.", "Lokasi wajib diisi dengan keterangan yang jelas, misalnya nama pintu atau area penjagaan.", "Status AKTIF menandakan Gate dapat digunakan; NONAKTIF menandakan Gate tidak digunakan untuk transaksi baru.", "Periksa ejaan nama dan lokasi karena informasi ini akan muncul pada daftar dan riwayat transaksi."] },
      { title: "Menyimpan dan menyiapkan QR", items: ["Simpan data Gate satu kali dan tunggu konfirmasi.", "Buka detail Gate yang baru dibuat untuk melihat QR terkait.", "Unduh QR dalam format yang disediakan aplikasi, lalu cetak dengan ukuran yang cukup dan kontras baik.", "Uji pemindaian menggunakan perangkat pengguna sebelum QR dipasang."] },
    ],
    note: "Pasang QR di lokasi Gate yang sesuai dan pastikan hanya kode yang masih berlaku yang dipajang."
  };
  if (pathname.startsWith("/pengelolaan/gate/") && pathname !== "/pengelolaan/gate/baru") return {
    title: "Detail Gate dan Pengelolaan QR",
    intro: "Halaman ini mengelola nama, lokasi, status Gate, serta QR yang dipakai pengguna untuk mencatat transaksi.",
    sections: [
      { title: "Memperbarui data Gate", items: ["Nama wajib diisi, panjang 3–100 karakter.", "Lokasi wajib diisi dan maksimal 200 karakter.", "Status AKTIF membuat Gate tersedia untuk alur scan; NONAKTIF digunakan untuk menonaktifkan Gate.", "Setelah mengubah data, tekan Simpan Perubahan dan pastikan informasi yang tampil sudah diperbarui."] },
      { title: "Menampilkan dan mengunduh QR", items: ["Bagian QR menampilkan kode yang terhubung dengan Gate ini.", "Gunakan tombol unduh PNG atau SVG sesuai kebutuhan cetak dan distribusi.", "SVG cocok untuk pencetakan yang membutuhkan skala; PNG praktis untuk penggunaan umum.", "Simpan file QR pada perangkat petugas yang bertanggung jawab dan jangan menyebarkannya secara terbuka."] },
      { title: "Regenerasi QR", items: ["Gunakan Regenerasi QR hanya jika QR lama perlu diganti atau diduga telah tersebar.", "Baca dialog konfirmasi sebelum menyetujui.", "Setelah berhasil, token baru hanya ditampilkan pada saat itu; simpan/unduh QR baru sebelum meninggalkan halaman.", "QR lama menjadi tidak berlaku. Segera ganti cetakan atau tampilan QR di lokasi Gate.", "Uji QR baru dengan pemindaian sebelum digunakan operasional."] },
    ],
    warning: "Regenerasi QR membatalkan QR lama. Jangan menutup atau meninggalkan halaman sebelum QR baru berhasil disimpan."
  };
  if (pathname === "/personel/baru") return {
    title: "Tambah Data Personel",
    intro: "Formulir ini membuat data Personel sekaligus kredensial akun sesuai kolom yang tersedia.",
    sections: [
      { title: "Mengisi identitas Personel", items: ["NRP wajib diisi berupa 6–12 digit angka. Periksa digit satu per satu dan pastikan belum terdaftar.", "Nama wajib diisi, minimal 3 dan maksimal 100 karakter; gunakan nama sesuai data administrasi.", "Pangkat wajib diisi sesuai pangkat resmi.", "Jabatan wajib diisi sesuai penugasan yang berlaku.", "Username wajib mengikuti format yang ditampilkan pada validasi formulir.", "Password digunakan untuk login awal. Buat password yang kuat dan sampaikan kepada pemilik akun secara aman."] },
      { title: "Menyimpan data", items: ["Lengkapi semua kolom wajib dan perbaiki pesan validasi yang muncul.", "Periksa NRP, nama, pangkat, jabatan, dan username sebelum menyimpan.", "Tekan Buat Personel satu kali dan tunggu proses selesai.", "Jika koneksi terputus, periksa daftar Personel sebelum mengulangi pembuatan untuk menghindari data ganda."] },
      { title: "Setelah pembuatan", items: ["Cari NRP pada daftar Personel untuk memastikan data sudah tercatat.", "Sampaikan username dan password awal secara pribadi kepada Personel.", "Minta pemilik akun menjaga kerahasiaan password dan menggantinya jika sistem meminta."] },
    ],
    warning: "NRP merupakan identitas penting untuk pencarian dan keterkaitan data. Kesalahan NRP dapat menyebabkan data tidak cocok."
  };
  if (pathname === "/personel/impor") return {
    title: "Impor Data Personel",
    intro: "Fitur impor digunakan untuk memasukkan sejumlah data Personel sekaligus menggunakan berkas dengan format yang didukung aplikasi.",
    sections: [
      { title: "Menyiapkan berkas", items: ["Gunakan format dan contoh berkas yang disediakan pada halaman impor jika tersedia.", "Pastikan kolom wajib seperti NRP, nama, pangkat, dan jabatan terisi sesuai format.", "Pastikan NRP berisi 6–12 digit angka dan tidak ada NRP duplikat dalam berkas.", "Periksa spasi tambahan, baris kosong, karakter khusus, dan ejaan nama sebelum mengunggah."] },
      { title: "Menjalankan impor", items: ["Pilih berkas dari perangkat melalui kontrol unggah.", "Periksa nama berkas yang dipilih sebelum menekan tombol impor.", "Tunggu proses validasi dan penyimpanan sampai selesai; jangan menutup halaman selama proses berlangsung.", "Baca ringkasan hasil atau daftar kesalahan yang ditampilkan aplikasi."] },
      { title: "Jika impor gagal sebagian", items: ["Unduh atau catat rincian baris yang gagal jika aplikasi menyediakannya.", "Perbaiki sumber berkas terlebih dahulu.", "Sebelum mengunggah ulang seluruh data, periksa daftar Personel untuk memastikan baris yang berhasil tidak dibuat ganda."] },
    ],
    warning: "Jangan mengunggah berkas yang belum diperiksa. Data impor dapat langsung menjadi data administrasi yang digunakan menu lain."
  };
  if (pathname.startsWith("/personel/") && pathname.endsWith("/edit")) return {
    title: "Ubah Data Personel",
    intro: "Halaman ini memperbarui data Personel yang sudah terdaftar. Identitas dan akun terkait perlu diperiksa sebelum menyimpan perubahan.",
    sections: [
      { title: "Memeriksa data", items: ["Pastikan Personel yang dibuka sesuai dengan nama dan NRP yang dimaksud.", "Periksa nama, pangkat, jabatan, dan kolom akun yang tersedia.", "NRP berfungsi sebagai identitas utama dan tidak boleh diubah sembarangan; perubahan identitas harus melalui prosedur administrasi.", "Pastikan username tetap sesuai dengan pemilik akun."] },
      { title: "Menyimpan perubahan", items: ["Ubah hanya informasi yang memang perlu diperbarui.", "Periksa ejaan dan kecocokan data dengan dokumen resmi.", "Tekan Simpan/Perbarui satu kali, lalu tunggu hasilnya.", "Kembali ke daftar Personel dan pastikan data yang diperbarui sudah tampil."] },
      { title: "Dampak perubahan", items: ["Data Personel dapat digunakan untuk pencarian, verifikasi Keluarga, dan laporan.", "Jika ada perubahan identitas yang berdampak pada tautan Keluarga, pastikan hubungan data tetap benar."] },
    ],
    warning: "Jangan mengubah data identitas untuk menyesuaikan transaksi. Koreksi harus berdasarkan data administrasi yang sah."
  };
  if (pathname.startsWith("/keluar-masuk/riwayat/") || pathname.startsWith("/riwayat/")) return {
    title: "Detail Riwayat Keluar-Masuk",
    intro: "Halaman ini menampilkan rincian satu aktivitas, termasuk informasi keluar, kembali, durasi, Gate, dan identitas pemilik transaksi.",
    sections: [
      { title: "Informasi transaksi", items: ["Jenis KELUAR menandakan catatan saat Personel meninggalkan area; KEMBALI menandakan catatan saat kembali.", "Gate menunjukkan lokasi scan yang tercatat untuk peristiwa tersebut.", "Waktu adalah waktu transaksi dicatat sistem.", "Durasi ditampilkan jika tersedia dan menunjukkan lama aktivitas di luar."] },
      { title: "Detail keluar dan kembali", items: ["Bagian Detail Keluar menampilkan Tujuan dan Keperluan yang diisi saat keluar.", "Bagian Detail Kembali menampilkan Gate Kembali dan Durasi Luar jika transaksi telah ditutup.", "Identitas Personel menampilkan nama, NRP, pangkat, dan jabatan yang terkait dengan transaksi.", "Tanda strip berarti informasi tidak tersedia pada catatan tersebut, bukan bukti bahwa informasi tidak pernah ada."] },
      { title: "Tindak lanjut", items: ["Gunakan tombol Kembali untuk kembali ke daftar riwayat.", "Jika transaksi tampak keliru, catat identitas, waktu, dan rincian transaksi lalu sampaikan kepada admin.", "Jangan membuat transaksi baru untuk memperbaiki transaksi lama tanpa mengikuti prosedur koreksi."] },
    ],
  };
  return {
    title: "Panduan Halaman",
    intro: "Panduan ini menjelaskan penggunaan dasar halaman yang sedang dibuka. Isi menu dan tindakan dapat berbeda sesuai role akun.",
    sections: [
      { title: "Cara menggunakan", items: ["Baca judul dan keterangan halaman untuk mengetahui tujuan menu.", "Periksa filter, kolom, tombol, dan status yang tersedia.", "Lakukan satu tindakan pada satu waktu dan periksa hasilnya sebelum melanjutkan.", "Jika menemukan kendala, catat pesan yang tampil dan hubungi admin."] },
      { title: "Keamanan", items: ["Gunakan akun pribadi.", "Jangan membagikan password atau QR terbatas.", "Lakukan tindakan administratif hanya sesuai kewenangan."] },
    ],
  };
}

export function PageGuide() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const guide = resolveGuide(pathname);
  return (
    <>
      <div className="mb-2 flex justify-end">
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)} aria-label={`Buka panduan ${guide.title}`}>
          <BookOpen className="mr-2 h-4 w-4" /> Panduan Halaman
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          <DialogHeader className="pr-7 text-left">
            <div className="mb-1 flex items-center gap-2 text-accent"><BookOpen className="h-5 w-5" /><span className="text-xs font-semibold uppercase tracking-wider">Pusat Bantuan GateOps</span></div>
            <DialogTitle>{guide.title}</DialogTitle>
            <DialogDescription>{guide.intro}</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            {guide.sections.map((section, index) => (
              <section key={section.title} className="space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="h-4 w-4 text-accent" />{index + 1}. {section.title}</h3>
                <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-text-secondary">
                  {section.items.map((item) => <li key={item} className="pl-1">{item}</li>)}
                </ol>
              </section>
            ))}
            {guide.note && <div className="flex gap-2 rounded-lg border border-border bg-background p-3 text-sm text-text-secondary"><Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" /><p>{guide.note}</p></div>}
            {guide.warning && <div className="flex gap-2 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-text-primary"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" /><p>{guide.warning}</p></div>}
            <div className="flex items-start gap-2 border-t border-border pt-3 text-xs text-text-secondary"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0" /><p>Gunakan panduan ini sebagai petunjuk operasional. Hak akses dan tombol yang tersedia mengikuti role akun Anda.</p></div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
