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
      { title: "Memahami kartu statistik", items: ["Bagian Personel menampilkan Total Personel Aktif, Di Dalam, Di Luar, dan Menunggu Persetujuan.", "Bagian Keluarga menampilkan Total Akun Keluarga Aktif, Di Dalam, Di Luar, dan Menunggu Pengaitan; hitungannya terpisah dari Personel.", "Di Dalam dan Di Luar menunjukkan status transaksi keluar-masuk yang tercatat, sedangkan Menunggu menunjukkan proses persetujuan/pengaitan yang belum selesai."] },
      { title: "Daftar aktivitas", items: ["Panel Sedang Di Luar menampilkan hingga 6 aktivitas aktif, beserta nama, kategori, NRP jika tersedia, Gate keluar, tujuan, keperluan, dan waktu keluar.", "Panel Aktivitas Terbaru menampilkan hingga 6 aktivitas terakhir, dengan penanda KELUAR atau KEMBALI.", "Gunakan informasi ini sebagai ringkasan awal; buka menu Riwayat untuk menelusuri detail dan periode yang lebih lengkap."] },
      { title: "Ringkasan GPS", items: ["Bagian GPS Tracking menampilkan hingga 8 akun, status GPS, koordinat terakhir jika tersedia, Gate, dan waktu pembaruan.", "AKTIF menunjukkan pembaruan lokasi masih segar; OFFLINE berarti data lokasi terakhir sudah tidak segar, bukan bukti bahwa orang tersebut sudah kembali.", "Buka menu GPS Tracking untuk melihat peta, daftar lengkap, dan waktu pembaruan."] },
      { title: "Alur tindak lanjut", items: ["Periksa kategori Personel atau Keluarga sebelum menafsirkan angka.", "Jika ada transaksi aktif yang perlu diperiksa, buka Riwayat dan cocokkan nama, Gate, tujuan, serta waktu.", "Jika lokasi perlu ditelusuri, buka GPS Tracking dan periksa waktu update terakhir.", "Jika data belum berubah, muat ulang halaman dan pastikan koneksi internet tersedia."] },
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
      { title: "Mencari dan menyaring data", items: ["Gunakan kolom pencarian untuk menemukan Personel berdasarkan nama, NRP, atau username.", "Filter status menyediakan Semua, Aktif, Nonaktif, dan Menunggu; gunakan sesuai kebutuhan pemeriksaan.", "Periksa jumlah data yang ditampilkan agar mengetahui apakah filter sedang aktif.", "Pada layar ponsel, data disajikan sebagai kartu; pada layar besar, data dapat disajikan sebagai tabel."] },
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
      { title: "Memahami ringkasan dan status", items: ["Dipantau adalah akun yang memiliki aktivitas keluar berstatus AKTIF dan masuk kelompok yang dipilih.", "AKTIF berarti koordinat tersedia dan pembaruan GPS diterima dalam 3 menit terakhir.", "OFFLINE berarti titik terakhir yang tersedia sudah tidak segar; periksa waktu pembaruan (umumnya lebih dari 3 menit) sebelum menilai posisi.", "TIDAK AKTIF berarti belum ada koordinat GPS yang dapat digunakan untuk menampilkan posisi.", "Peta hanya dapat menampilkan titik yang memiliki koordinat valid; periksa waktu pembaruan sebelum menilai posisi."] },
      { title: "Menggunakan peta dan daftar", items: ["Data GPS dimuat saat halaman dibuka dan diperbarui otomatis setiap 15 detik selama halaman tetap terbuka.", "Peta menampilkan titik yang memiliki koordinat valid; akun tanpa koordinat tetap dapat muncul di daftar.", "Pilih penanda pada peta untuk melihat informasi akun dan perjalanan yang tersedia.", "Daftar dan Detail GPS menampilkan nama, identitas yang tersedia, status, Gate, tujuan, keperluan, koordinat, dan waktu update terakhir."] },
      { title: "Jika lokasi tidak muncul atau tidak berubah", items: ["Pastikan akun yang dipantau benar-benar sedang DI LUAR.", "Pastikan perangkat mengaktifkan layanan lokasi dan izin lokasi browser.", "Pastikan perangkat memiliki koneksi internet dan halaman GateOps masih berjalan.", "Minta pengguna membuka kembali Beranda agar browser mencoba mengirim lokasi terbaru.", "Perlu diingat: GPS berbasis browser bukan pelacakan latar belakang yang dijamin ketika browser ditutup atau perangkat terkunci."] },
    ],
    warning: "Jangan menyimpulkan seseorang berada di tempat tertentu hanya dari status OFFLINE atau koordinat lama. Periksa waktu pembaruan terakhir dan konfirmasi melalui prosedur satuan."
  },
  "/riwayat": {
    title: "Riwayat dan Laporan Keluar-Masuk",
    intro: "Halaman ini digunakan untuk menelusuri catatan aktivitas keluar dan kembali yang telah tersimpan.",
    sections: [
      { title: "Menelusuri riwayat", items: ["Atur Tanggal Mulai dan Tanggal Akhir untuk membatasi periode transaksi.", "Gunakan filter Nama, NRP, Gate, Tujuan, dan Status sesuai kebutuhan; halaman ini tidak menyediakan filter jenis transaksi terpisah.", "Status AKTIF berarti transaksi keluar belum memiliki catatan kembali; SELESAI berarti transaksi telah ditutup dengan pencatatan kembali.", "Hasil ditampilkan maksimal 25 transaksi per halaman. Buka detail dari baris/kartu transaksi untuk memeriksa rincian."] },
      { title: "Membaca detail aktivitas", items: ["Periksa nama dan identitas akun yang melakukan transaksi.", "Periksa jenis transaksi: keluar atau kembali.", "Periksa waktu, gate, tujuan, dan keperluan yang tercatat.", "Jika tersedia durasi, nilai tersebut dihitung dari waktu keluar hingga pencatatan kembali."] },
      { title: "Pemeriksaan data", items: ["Gunakan filter yang sama ketika membandingkan laporan.", "Jika data tidak ditemukan, hapus filter yang terlalu spesifik dan coba kembali.", "Riwayat merupakan catatan sistem; koreksi data harus mengikuti kewenangan dan prosedur administrasi."] },
    ],
    note: "Periksa detail transaksi sebelum menggunakan informasi sebagai bahan laporan."
  },
  "/keluar-masuk/scan": {
    title: "Scan QR Keluar-Masuk",
    intro: "Halaman ini mencatat keluar atau kembali dengan memindai QR Gate. Urutan layar berbeda sesuai status kehadiran akun.",
    sections: [
      { title: "Jika status DI DALAM — mencatat keluar", items: ["Tekan Scan QR untuk Keluar.", "Isi Tujuan dan Keperluan terlebih dahulu pada formulir yang muncul; pastikan keduanya benar dan sesuai kegiatan.", "Setelah formulir valid, aplikasi membuka kamera. Izinkan akses kamera jika diminta.", "Arahkan kamera belakang ke QR Gate yang masih berlaku sampai kode terbaca. Data keluar dikirim setelah QR berhasil dipindai.", "Setelah berhasil, aplikasi kembali ke Beranda dan status berubah menjadi DI LUAR."] },
      { title: "Jika status DI LUAR — mencatat kembali", items: ["Periksa informasi aktivitas yang masih terbuka, seperti Gate keluar, tujuan, keperluan, dan waktu keluar.", "Tekan Scan QR untuk Kembali. Kamera langsung dibuka tanpa formulir Tujuan/Keperluan baru.", "Arahkan kamera ke QR Gate yang masih berlaku untuk mencatat kepulangan.", "Setelah berhasil, aplikasi kembali ke Beranda dan status berubah menjadi DI DALAM."] },
      { title: "Mengatasi kendala", items: ["Gunakan browser yang mendukung kamera dan akses situs melalui HTTPS.", "Izinkan akses kamera untuk GateOps, bersihkan lensa, dan pastikan QR tidak terpotong atau silau.", "Jika pemindaian gagal, periksa pesan kesalahan dan pastikan QR Gate masih berlaku.", "Jangan mengirim transaksi berulang kali jika belum yakin transaksi sebelumnya gagal; periksa status Beranda dan Riwayat Saya terlebih dahulu."] },
    ],
    warning: "QR lama yang telah diregenerasi tidak dapat digunakan. Jangan membagikan token QR kepada pihak yang tidak berwenang."
  },
  "/keluar-masuk/riwayat": {
    title: "Riwayat Aktivitas Saya",
    intro: "Halaman ini menampilkan riwayat keluar-masuk milik akun yang sedang login, dengan pemuatan data per halaman.",
    sections: [
      { title: "Membaca daftar", items: ["Setiap kartu/baris mewakili satu aktivitas keluar yang tercatat untuk akun Anda.", "Periksa waktu keluar, Gate, tujuan, keperluan, status, dan durasi jika ditampilkan.", "Status AKTIF berarti transaksi keluar belum ditutup dengan pencatatan kembali; status selesai berarti sudah kembali.", "Daftar memuat maksimal 25 aktivitas per halaman. Gunakan navigasi halaman untuk melihat catatan yang lebih lama."] },
      { title: "Melihat detail dan kembali", items: ["Pilih aktivitas untuk membuka rincian transaksi.", "Gunakan tombol kembali pada halaman detail untuk kembali ke Riwayat Aktivitas Saya.", "Tombol kembali dari daftar mengarahkan Anda ke Beranda."] },
      { title: "Jika catatan tidak sesuai", items: ["Pastikan akun yang sedang digunakan benar.", "Muat ulang halaman dan periksa koneksi internet.", "Laporkan tanggal, perkiraan waktu, dan rincian aktivitas kepada admin; jangan membuat transaksi baru sebagai pengganti catatan lama."] },
    ],
    note: "Halaman ini tidak menyediakan filter pencarian atau filter tanggal; gunakan navigasi halaman untuk menelusuri catatan."
  },
  "/keluarga": {
    title: "Dashboard Keluarga",
    intro: "Halaman ini menampilkan status pengaitan akun Keluarga dengan Personel serta informasi Personel yang terhubung.",
    sections: [
      { title: "Memahami status pengaitan", items: ["MENUNGGU berarti pengajuan pengaitan belum diputuskan oleh petugas berwenang.", "DISETUJUI berarti akun Keluarga telah terhubung dengan data Personel.", "DITOLAK berarti pengajuan tidak disetujui; ikuti keterangan pada halaman atau hubungi Super Admin melalui jalur resmi.", "Jika informasi Personel tidak tampil, periksa apakah pengaitan sudah disetujui."] },
      { title: "Memeriksa data Personel", items: ["Jika pengaitan disetujui, periksa NRP, nama, pangkat, jabatan, dan status kehadiran Personel yang ditampilkan.", "Informasi pada halaman ini bersifat pemantauan hubungan akun, bukan formulir untuk mengubah data Personel.", "Untuk pencatatan keluar-masuk akun Keluarga, gunakan Beranda dan pintasan scan yang tersedia pada navigasi."] },
      { title: "Jika status bermasalah", items: ["Jangan mengirim pengajuan berulang kali sebelum memeriksa status yang sedang berjalan.", "Jika NRP atau Personel yang terhubung tidak sesuai, segera hubungi Super Admin agar diperiksa."] },
    ],
    note: "Halaman Dashboard Keluarga tidak menyediakan tindakan untuk menyetujui pengaitan; keputusan dilakukan petugas melalui menu Verifikasi Keluarga."
  },
  "/keluarga/verifikasi": {
    title: "Verifikasi Pengaitan Keluarga",
    intro: "Halaman ini memeriksa permohonan akun Keluarga untuk dihubungkan dengan Personel berdasarkan NRP yang diajukan.",
    sections: [
      { title: "Menyaring pengajuan", items: ["Filter status menyediakan Menunggu, Disetujui, Ditolak, dan Semua.", "Daftar memuat maksimal 25 pengajuan per halaman.", "Periksa Nama Keluarga, Username, NRP Diajukan, Personel Cocok, Waktu Pengajuan, dan Status."] },
      { title: "Memutuskan pengajuan", items: ["Setujui hanya jika kolom Personel Cocok menampilkan Personel yang benar dan identitas telah diverifikasi.", "Jika NRP tidak ditemukan, tombol Setujui tidak tersedia; periksa NRP dan data Personel sebelum mengambil langkah lain.", "Tolak pengajuan yang tidak sesuai. Sistem tidak meminta alasan penolakan pada halaman ini.", "Setelah keputusan, periksa perubahan status pada daftar."] },
      { title: "Tindakan pada pengajuan yang sudah diputuskan", items: ["Untuk status DISETUJUI tersedia tindakan Cabut & Hapus; tindakan ini mencabut pengaitan dan menghapus akun Keluarga.", "Untuk status DITOLAK tersedia tindakan Hapus untuk menghapus akun/pengajuan tersebut.", "Tindakan hapus bersifat administratif dan berdampak pada akun; pastikan pilihan benar sebelum menjalankannya."] },
    ],
    warning: "Jangan menyetujui pengajuan hanya berdasarkan nama yang mirip. Cocokkan NRP, Personel yang ditemukan, dan data pendukung."
  },
  "/pengelolaan/keluarga": {
    title: "Data Keluarga",
    intro: "Halaman administrasi untuk menelusuri akun Keluarga, status akun, dan informasi Personel yang terhubung.",
    sections: [
      { title: "Mencari akun", items: ["Kolom pencarian menerima nama atau username Keluarga.", "Filter status membatasi daftar ke akun AKTIF atau NONAKTIF; pilih Semua untuk menampilkan seluruh status.", "Daftar memuat maksimal 25 akun per halaman. Gunakan navigasi halaman untuk data berikutnya."] },
      { title: "Membaca data", items: ["Periksa nama dan username sebagai identitas akun Keluarga.", "Periksa informasi Personel terkait untuk memastikan akun terhubung ke Personel yang benar.", "Bedakan status akun dari status pengaitan; keduanya menjelaskan hal yang berbeda."] },
      { title: "Tindak lanjut", items: ["Jika akun belum memiliki Personel terkait, buka menu Verifikasi Keluarga untuk memeriksa permohonan pengaitan.", "Jika identitas atau hubungan data tampak tidak sesuai, catat nama dan username lalu laporkan kepada Super Admin.", "Halaman daftar ini digunakan untuk pencarian dan pemantauan; tidak tersedia formulir ubah data langsung di sini."] },
    ],
    note: "Data Keluarga dan Personel saling berkaitan. Pastikan kecocokan identitas sebelum mengambil tindak lanjut administratif."
  },
  "/pengelolaan/gate": {
    title: "Manajemen Gate",
    intro: "Halaman ini menampilkan daftar Gate dan menjadi titik awal untuk menambah, mencari, serta membuka pengelolaan QR.",
    sections: [
      { title: "Mencari Gate", items: ["Kolom pencarian menerima nama Gate atau lokasi.", "Filter status menyediakan Semua, AKTIF, dan NONAKTIF.", "Daftar memuat maksimal 25 Gate per halaman. Periksa nama, lokasi, dan status sebelum memilih Gate."] },
      { title: "Menambah dan membuka Gate", items: ["Tekan Tambah Gate untuk mendaftarkan Gate baru; setelah berhasil QR dan token muncul pada formulir pembuatan.", "Pilih Gate pada daftar untuk membuka Detail Gate dan mengubah nama, lokasi, atau status.", "QR lama tidak dapat ditampilkan ulang dari halaman detail karena token mentah hanya ditampilkan saat dibuat atau diregenerasi."] },
      { title: "Keamanan QR", items: ["Simpan QR pada perangkat petugas yang bertanggung jawab dan pasang di lokasi yang sesuai.", "Jika token diduga tersebar atau QR perlu diganti, buka Detail Gate dan gunakan Regenerasi QR.", "Regenerasi langsung membatalkan QR lama; segera ganti cetakan yang terpasang."] },
    ],
    warning: "Jangan menganggap QR lama tetap berlaku setelah regenerasi. Uji QR baru dan ganti semua salinan fisik/digital yang lama."
  },
  "/pengelolaan/pendaftaran": {
    title: "Pendaftaran dan Persetujuan Personel",
    intro: "Halaman ini memiliki dua tab: pengelolaan satu link pendaftaran Personel dan daftar pengajuan Personel yang menunggu persetujuan.",
    sections: [
      { title: "Tab Link Pendaftaran", items: ["Periksa badge status AKTIF atau NONAKTIF sebelum membagikan link.", "Satu link dapat digunakan banyak Personel dan tidak memiliki batas waktu selama link tetap aktif.", "Gunakan kontrol pada halaman untuk mengaktifkan/menonaktifkan atau menyalin link yang disediakan aplikasi.", "Jika link dinonaktifkan, calon pendaftar tidak dapat menggunakannya untuk pendaftaran baru."] },
      { title: "Tab Menunggu Persetujuan", items: ["Buka tab Menunggu Persetujuan untuk melihat pengajuan pendaftaran Personel.", "Periksa identitas dan data pengajuan sebelum memilih tindakan persetujuan atau penolakan.", "Setelah mengambil keputusan, periksa kembali daftar dan status pengajuan.", "Jangan menyetujui data yang belum cocok dengan dokumen administrasi resmi."] },
      { title: "Pembedaan proses", items: ["Menu ini untuk link dan persetujuan pendaftaran Personel.", "Pengaitan akun Keluarga dengan Personel diperiksa pada menu Verifikasi Keluarga, bukan pada tab persetujuan Personel."] },
    ],
    warning: "Link pendaftaran yang aktif dapat dibagikan ke banyak calon Personel. Distribusikan hanya melalui saluran resmi."
  },
  "/pengelolaan/akun": {
    title: "Pengelolaan Akun",
    intro: "Halaman ini digunakan untuk mencari akun Super Admin dan Komandan, memeriksa role/status, serta membuka tindakan administrasi.",
    sections: [
      { title: "Mencari dan memfilter", items: ["Kolom pencarian menerima nama, username, atau NRP.", "Filter Role membatasi daftar ke Super Admin atau Komandan.", "Filter Status membatasi daftar ke AKTIF atau NONAKTIF; pilih Semua untuk menghapus batasan.", "Daftar menampilkan maksimal 25 akun per halaman."] },
      { title: "Membuka dan mengelola akun", items: ["Pilih Detail untuk melihat identitas, role, status, waktu dibuat, dan tindakan akun.", "Gunakan Tambah Akun untuk membuat akun Super Admin atau Komandan sesuai kewenangan.", "Dari halaman detail akun, admin dapat mengubah data, mengaktifkan/menonaktifkan akun, atau mereset password untuk akun yang memenuhi ketentuan.", "Password sementara hasil reset hanya ditampilkan sekali; salin dan sampaikan secara pribadi kepada pemilik akun."] },
      { title: "Keamanan", items: ["Jangan menonaktifkan satu-satunya akun Super Admin aktif.", "Jangan membagikan password sementara di grup umum.", "Role menentukan kewenangan. Berikan Super Admin hanya kepada petugas yang memang bertanggung jawab mengelola sistem."] },
    ],
    warning: "Perubahan role/status dan reset password berdampak langsung pada akses pengguna. Pastikan akun yang dipilih benar sebelum bertindak."
  },
  "/pengelolaan/audit": {
    title: "Audit Log",
    intro: "Audit Log menampilkan jejak tindakan administratif dan peristiwa penting yang dicatat sistem.",
    sections: [
      { title: "Mengatur filter", items: ["Tanggal Mulai dan Tanggal Akhir membatasi waktu kejadian; isi salah satu atau keduanya sesuai kebutuhan penelusuran.", "Username Pelaku mencari berdasarkan username akun yang melakukan tindakan, bukan nama objek yang diubah.", "Filter Aksi menyediakan antara lain pembuatan/perubahan akun, perubahan status dan password, pendaftaran/persetujuan Personel, impor Personel, perubahan Gate/regenerasi QR, verifikasi Keluarga, serta transaksi keluar dan kembali.", "Gunakan Reset Filter untuk menghapus seluruh parameter dan kembali ke daftar awal."] },
      { title: "Membaca hasil", items: ["Tabel menampilkan Waktu, Pelaku, Role, Aksi, Objek, ID Objek, dan Metadata.", "Metadata berisi rincian tambahan dalam format data; baca dengan hati-hati karena dapat memuat informasi teknis.", "Daftar memuat maksimal 25 catatan per halaman. Gunakan navigasi halaman untuk melihat catatan lebih lama."] },
      { title: "Batasan dan tindak lanjut", items: ["Audit Log membantu menelusuri tindakan, tetapi bukan pengganti dokumen administrasi resmi.", "Tidak semua aktivitas pengguna harus selalu menghasilkan catatan audit.", "Jika menemukan tindakan yang tidak dikenal, catat waktu, pelaku, aksi, dan ID objek untuk pemeriksaan oleh admin berwenang."] },
    ],
    note: "Audit Log merupakan catatan pemeriksaan. Halaman ini tidak menyediakan tindakan untuk mengubah atau menghapus catatan."
  },
  "/pengelolaan/reset-data": {
    title: "Reset Data Pabrik",
    intro: "Fitur ini menghapus data operasional dan akun lain, dengan mempertahankan akun Admin Utama yang sedang login.",
    sections: [
      { title: "Dampak reset", items: ["Akun selain Admin Utama yang sedang login akan dihapus.", "Riwayat keluar-masuk, Audit Log, data GPS, tautan Keluarga, Gate/token QR, tautan pendaftaran, sesi, dan batas percobaan login lain akan dihapus.", "Username dan password Admin Utama yang sedang login tetap dipertahankan.", "Tindakan ini permanen dan tidak menyediakan pemulihan dari halaman reset."] },
      { title: "Syarat dan konfirmasi", items: ["Gunakan hanya setelah keputusan reset disetujui pejabat berwenang dan data yang wajib disimpan telah diarsipkan melalui prosedur resmi.", "Ketik persis RESET DATA PABRIK GATEOPS pada kolom konfirmasi.", "Setelah menekan tombol reset, browser menampilkan konfirmasi terakhir. Batalkan jika belum yakin.", "Jika diteruskan, proses reset mengakhiri sesi dan mengarahkan pengguna ke halaman login. Login kembali dengan akun Admin Utama yang dipertahankan."] },
      { title: "Setelah reset", items: ["Periksa bahwa akun Admin Utama dapat digunakan.", "Buat kembali Gate dan QR, tautan pendaftaran, serta akun pengguna sesuai kebutuhan operasional.", "Lakukan uji transaksi sebelum aplikasi digunakan kembali."] },
    ],
    warning: "Reset menghapus data secara permanen. Jangan menjalankannya untuk uji coba atau sekadar membersihkan satu transaksi."
  },
  "/pengaturan": {
    title: "Pengaturan Akun",
    intro: "Halaman ini menampilkan profil akun yang sedang login dan menyediakan tindakan untuk mengganti password atau keluar.",
    sections: [
      { title: "Memeriksa profil", items: ["Periksa nama, username, dan role yang ditampilkan.", "NRP hanya ditampilkan jika tersedia pada akun.", "Jika identitas tidak sesuai, hubungi admin; halaman ini tidak menyediakan pengubahan nama atau username."] },
      { title: "Mengganti password", items: ["Pilih Ubah Password untuk membuka formulir penggantian password.", "Ikuti instruksi pada formulir; jika diminta, masukkan password saat ini, password baru, dan konfirmasi password baru.", "Jangan gunakan password yang sama dengan akun lain dan jangan membagikannya kepada siapa pun."] },
      { title: "Keluar dengan aman", items: ["Tekan Keluar dari akun untuk mengakhiri sesi.", "Pada perangkat bersama, pastikan halaman kembali ke login sebelum perangkat ditinggalkan.", "Keluar tidak menghapus akun maupun riwayat aktivitas."] },
    ],
    note: "Jika lupa password atau akun terkunci, hubungi admin melalui jalur resmi."
  },
  "/laporan": {
    title: "Laporan PDF",
    intro: "Halaman ini menghasilkan dokumen PDF riwayat aktivitas keluar-masuk berdasarkan periode dan filter yang dipilih.",
    sections: [
      { title: "Mengisi parameter wajib", items: ["Tanggal Mulai dan Tanggal Akhir wajib diisi sebelum laporan dibuat.", "Rentang laporan maksimal 31 hari. Pastikan tanggal akhir tidak lebih awal daripada tanggal mulai.", "Filter Nama, NRP, Gate, Tujuan, dan Status bersifat opsional.", "Status Semua menyertakan aktivitas AKTIF dan SELESAI; pilih status tertentu jika hanya membutuhkan salah satunya."] },
      { title: "Membuat dan menyimpan PDF", items: ["Periksa kembali semua parameter sebelum menekan tombol buat laporan.", "Sistem mengambil data sesuai filter dan mengunduh file PDF secara otomatis jika berhasil.", "Nama file memuat periode tanggal yang dipilih; simpan pada lokasi dokumen resmi yang sesuai.", "Batas pengambilan data adalah maksimal 5.000 baris. Jika hasil terlalu besar, persempit periode atau filter."] },
      { title: "Jika gagal", items: ["Baca pesan validasi yang tampil; lengkapi tanggal atau perbaiki rentang periode.", "Jika koneksi terputus, periksa folder unduhan sebelum mengulang proses.", "Jika hasil tidak sesuai, buat ulang laporan dengan filter yang telah diperiksa."] },
    ],
    warning: "Periksa periode dan filter sebelum membagikan PDF karena laporan dapat memuat data identitas dan aktivitas Personel."
  },

  "/login": {
    title: "Panduan Login GateOps",
    intro: "Halaman login digunakan oleh seluruh pengguna untuk masuk dengan username dan password yang telah terdaftar.",
    sections: [
      { title: "Masuk ke akun", items: ["Masukkan username akun GateOps; kolom username otomatis menggunakan huruf kecil.", "Masukkan password, lalu tekan Masuk ke GateOps satu kali.", "Super Admin dan Komandan diarahkan ke Dashboard Komando; Personel ke Beranda; Keluarga ke Dashboard Keluarga.", "Jika akun diwajibkan mengganti password, sistem mengarahkan ke halaman Ganti Password sebelum masuk ke halaman utama."] },
      { title: "Jika gagal login", items: ["Periksa ejaan username dan pastikan password benar; perhatikan Caps Lock pada perangkat.", "Baca pesan kesalahan yang tampil. Akun nonaktif atau terkunci perlu ditangani admin melalui prosedur resmi.", "Jika lupa password, hubungi Super Admin; halaman login tidak menyediakan pemulihan password mandiri.", "Untuk registrasi Keluarga, gunakan tautan Registrasi Keluarga. Pendaftaran Personel dilakukan melalui link khusus dari admin."] },
    ],
    warning: "Jangan membagikan password atau menggunakan akun milik orang lain. Pastikan alamat situs GateOps benar sebelum memasukkan kredensial."
  },
  "/ganti-password": {
    title: "Panduan Ganti Password",
    intro: "Halaman ini digunakan untuk mengganti password akun, termasuk saat sistem mewajibkan penggantian setelah login.",
    sections: [
      { title: "Penggantian biasa", items: ["Jika halaman menampilkan kolom Password Lama, isi password yang saat ini digunakan.", "Isi Password Baru dan ulangi pada Konfirmasi Password Baru; keduanya harus sama.", "Password baru harus berbeda dari password lama untuk alur penggantian biasa.", "Tekan Simpan Password dan tunggu pesan hasil. Jika berhasil, Anda diarahkan kembali ke Pengaturan."] },
      { title: "Penggantian wajib", items: ["Jika halaman dibuka setelah login dengan kewajiban ganti password, kolom Password Lama tidak ditampilkan.", "Isi password baru dan konfirmasinya, lalu simpan. Setelah berhasil, Anda diarahkan ke Beranda.", "Jika gagal, baca pesan kesalahan dan periksa kembali konfirmasi password."] },
      { title: "Keamanan akun", items: ["Gunakan password yang tidak mudah ditebak dan tidak digunakan bersama akun lain.", "Jangan mengirim password melalui grup atau menyimpannya di tempat yang dapat diakses umum.", "Jika Anda tidak merasa melakukan perubahan password, segera laporkan kepada Super Admin."] },
    ],
    warning: "Jangan menutup halaman sebelum proses penyimpanan selesai. Jangan pernah memberikan password lama maupun baru kepada petugas lain."
  },
  "/registrasi-keluarga": {
    title: "Panduan Registrasi Keluarga",
    intro: "Formulir ini membuat akun Keluarga dan mengajukan pengaitan ke data Personel berdasarkan NRP yang dimasukkan.",
    sections: [
      { title: "Mengisi formulir", items: ["NRP Personel wajib 6–12 digit angka. Masukkan NRP Personel yang benar-benar akan dihubungkan.", "Nama wajib 3–100 karakter.", "Username harus diawali huruf kecil dan berisi 3–32 karakter; karakter yang diizinkan adalah huruf kecil, angka, titik, dan garis bawah.", "Password wajib diisi dan maksimal 256 karakter; gunakan password yang kuat dan rahasia.", "Periksa semua data sebelum menekan Daftar. Username atau NRP yang sudah digunakan tidak dapat didaftarkan kembali."] },
      { title: "Setelah mendaftar", items: ["Sistem mengirim pengajuan pengaitan untuk diperiksa petugas berwenang.", "Setelah pendaftaran berhasil, masuk melalui halaman Login menggunakan username dan password yang dibuat.", "Status pengaitan dapat diperiksa pada Dashboard Keluarga. Akses pemantauan Personel mengikuti hasil verifikasi.", "Jika NRP salah atau Personel yang dituju tidak cocok, hubungi Super Admin; jangan membuat banyak akun untuk mencoba NRP lain."] },
    ],
    warning: "Pastikan NRP milik Personel yang benar. Pengaitan hanya boleh disetujui setelah identitas dan hubungan diverifikasi."
  },
  "/registrasi-persit": {
    title: "Panduan Registrasi Keluarga",
    intro: "Halaman ini merupakan alamat alternatif untuk formulir registrasi Keluarga. Data yang diminta dan alur verifikasinya sama.",
    sections: [
      { title: "Mengisi formulir", items: ["Masukkan NRP Personel 6–12 digit angka.", "Masukkan nama lengkap 3–100 karakter.", "Username harus diawali huruf kecil dan terdiri dari 3–32 karakter huruf kecil, angka, titik, atau garis bawah.", "Masukkan password dan periksa kembali sebelum menekan Daftar. Password maksimal 256 karakter.", "Jika NRP atau username sudah digunakan, periksa data dan hubungi admin bila diperlukan."] },
      { title: "Setelah registrasi", items: ["Pengaitan akun akan menunggu pemeriksaan petugas berwenang.", "Masuk melalui Login setelah pendaftaran berhasil.", "Periksa status pengaitan pada Dashboard Keluarga."] },
    ],
    note: "Gunakan alamat Registrasi Keluarga pada halaman Login untuk jalur registrasi yang ditampilkan kepada pengguna."
  },
  "/setup": {
    title: "Panduan Setup Super Admin Pertama",
    intro: "Halaman setup hanya digunakan untuk membuat akun Super Admin pertama pada instalasi GateOps yang belum memiliki Super Admin.",
    sections: [
      { title: "Mengisi data awal", items: ["Masukkan Kode Setup yang disediakan melalui konfigurasi server. Kode ini bukan password akun dan tidak boleh dibagikan.", "Masukkan nama lengkap 3–100 karakter.", "Username harus diawali huruf kecil dan terdiri dari 3–32 karakter huruf kecil, angka, titik, atau garis bawah.", "Buat password rahasia dengan panjang maksimal 256 karakter.", "Tekan Buat Super Admin dan tunggu konfirmasi Setup Selesai."] },
      { title: "Setelah setup", items: ["Jika setup berhasil, sistem mengarahkan ke halaman Login.", "Gunakan username dan password yang baru dibuat untuk masuk.", "Setelah Super Admin pertama tersedia, halaman setup tidak lagi dapat digunakan untuk membuat akun awal tambahan."] },
    ],
    warning: "Lakukan setup hanya pada instalasi baru oleh petugas yang berwenang. Jangan menuliskan atau mengirim Kode Setup di percakapan atau dokumen publik."
  },

};

function resolveGuide(pathname: string): Guide {
  if (guides[pathname]) return guides[pathname];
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
      { title: "Menggunakan tindakan", items: ["Ubah Data membuka formulir untuk memperbarui nama, username, dan data yang tersedia.", "Nonaktifkan Akun menghentikan akses login akun yang dipilih. Gunakan hanya setelah ada keputusan yang berwenang.", "Aktifkan Akun mengembalikan akses akun yang sebelumnya nonaktif.", "Reset Password tersedia untuk akun selain Super Admin dan bukan akun yang sedang login. Password sementara ditampilkan satu kali melalui pemberitahuan; simpan dan sampaikan secara pribadi."] },
      { title: "Pembatasan penting", items: ["Akun yang sedang digunakan tidak menampilkan tindakan tertentu untuk mencegah pengguna mengunci atau mengubah akses dirinya sendiri.", "Sebelum menonaktifkan akun, pastikan ada admin lain yang berwenang untuk melanjutkan administrasi.", "Setelah tindakan, kembali ke daftar akun dan pastikan status sudah sesuai."] },
    ],
    warning: "Jangan menonaktifkan satu-satunya akun Super Admin aktif. Pastikan selalu ada akun administrator yang sah untuk mengelola sistem."
  };
  if (pathname === "/pengelolaan/gate/baru") return {
    title: "Tambah Gate",
    intro: "Formulir ini mendaftarkan titik Gate baru beserta QR yang akan digunakan untuk pencatatan keluar-masuk.",
    sections: [
      { title: "Mengisi data Gate", items: ["Nama Gate wajib diisi dan sebaiknya menggunakan nama lokasi yang mudah dikenali petugas.", "Lokasi wajib diisi dengan keterangan yang jelas, misalnya nama pintu atau area penjagaan.", "Status AKTIF menandakan Gate dapat digunakan; NONAKTIF menandakan Gate tidak digunakan untuk transaksi baru.", "Periksa ejaan nama dan lokasi karena informasi ini akan muncul pada daftar dan riwayat transaksi."] },
      { title: "Menyimpan dan menyiapkan QR", items: ["Isi Nama Gate dan Lokasi; status awal AKTIF dapat diubah jika Gate belum siap digunakan.", "Tekan Buat Gate satu kali. Setelah berhasil, QR Code dan token ditampilkan langsung pada halaman ini.", "Token hanya ditampilkan sekali. Unduh/simpan QR atau salin token sebelum meninggalkan halaman.", "Cetak QR dengan ukuran dan kontras yang memadai, lalu uji pemindaian sebelum dipasang."] },
    ],
    note: "Pasang QR di lokasi Gate yang sesuai dan pastikan hanya kode yang masih berlaku yang dipajang."
  };
  if (pathname.startsWith("/pengelolaan/gate/") && pathname !== "/pengelolaan/gate/baru") return {
    title: "Detail Gate dan Pengelolaan QR",
    intro: "Halaman ini mengelola nama, lokasi, status Gate, serta QR yang dipakai pengguna untuk mencatat transaksi.",
    sections: [
      { title: "Memperbarui data Gate", items: ["Nama wajib diisi, panjang 3–100 karakter.", "Lokasi wajib diisi dan maksimal 200 karakter.", "Status AKTIF membuat Gate tersedia untuk alur scan; NONAKTIF digunakan untuk menonaktifkan Gate.", "Setelah mengubah data, tekan Simpan Perubahan dan pastikan informasi yang tampil sudah diperbarui."] },
      { title: "Menampilkan dan mengunduh QR", items: ["Token QR lama tidak dapat ditampilkan kembali setelah halaman dibuat atau dimuat ulang.", "Untuk memperoleh QR yang dapat diunduh, tekan Regenerasi QR dan setujui konfirmasi; token baru akan ditampilkan satu kali.", "Unduh QR PNG atau SVG dari QR baru, lalu simpan dan cetak sebelum meninggalkan halaman.", "Simpan file QR pada perangkat petugas yang bertanggung jawab dan jangan menyebarkannya secara terbuka."] },
      { title: "Regenerasi QR", items: ["Gunakan Regenerasi QR hanya jika QR lama perlu diganti atau diduga telah tersebar.", "Baca dialog konfirmasi sebelum menyetujui.", "Setelah berhasil, token baru hanya ditampilkan pada saat itu; simpan/unduh QR baru sebelum meninggalkan halaman.", "QR lama menjadi tidak berlaku. Segera ganti cetakan atau tampilan QR di lokasi Gate.", "Uji QR baru dengan pemindaian sebelum digunakan operasional."] },
    ],
    warning: "Regenerasi QR membatalkan QR lama. Jangan menutup atau meninggalkan halaman sebelum QR baru berhasil disimpan."
  };
  if (pathname === "/personel/baru") return {
    title: "Tambah Data Personel",
    intro: "Formulir ini membuat data Personel sekaligus kredensial akun sesuai kolom yang tersedia.",
    sections: [
      { title: "Mengisi identitas Personel", items: ["NRP wajib diisi berupa 6–12 digit angka. Periksa digit satu per satu dan pastikan belum terdaftar.", "Nama wajib diisi, minimal 3 dan maksimal 100 karakter; gunakan nama sesuai data administrasi.", "Pangkat wajib diisi dan maksimal 100 karakter.", "Jabatan wajib diisi dan maksimal 100 karakter.", "Username wajib diawali huruf kecil, hanya berisi huruf kecil/angka/titik/garis bawah, dan panjang 3–32 karakter.", "Password wajib diisi dan maksimal 256 karakter. Buat password yang kuat dan sampaikan kepada pemilik akun secara aman."] },
      { title: "Menyimpan data", items: ["Lengkapi semua kolom wajib dan perbaiki pesan validasi yang muncul.", "Periksa NRP, nama, pangkat, jabatan, dan username sebelum menyimpan.", "Tekan Buat Personel satu kali dan tunggu proses selesai.", "Jika koneksi terputus, periksa daftar Personel sebelum mengulangi pembuatan untuk menghindari data ganda."] },
      { title: "Setelah pembuatan", items: ["Cari NRP pada daftar Personel untuk memastikan data sudah tercatat.", "Sampaikan username dan password awal secara pribadi kepada Personel.", "Minta pemilik akun menjaga kerahasiaan password dan menggantinya jika sistem meminta."] },
    ],
    warning: "NRP merupakan identitas penting untuk pencarian dan keterkaitan data. Kesalahan NRP dapat menyebabkan data tidak cocok."
  };
  if (pathname === "/personel/impor") return {
    title: "Impor Data Personel",
    intro: "Fitur impor digunakan untuk memasukkan sejumlah data Personel sekaligus menggunakan berkas dengan format yang didukung aplikasi.",
    sections: [
      { title: "Menyiapkan berkas", items: ["Gunakan tombol Unduh Contoh untuk memperoleh template CSV.", "Header wajib persis memuat nrp,nama,pangkat,jabatan,username,password; urutan kolom boleh mengikuti header.", "Maksimal 500 baris data. NRP harus 6–12 digit; Nama 3–100 karakter; Pangkat dan Jabatan maksimal 100 karakter; Username 3–32 karakter dengan huruf kecil/angka/titik/garis bawah dan diawali huruf; Password maksimal 256 karakter.", "Berkas dibaca sebagai CSV sederhana dengan pemisah koma. Hindari tanda koma di dalam nilai kolom agar jumlah kolom tidak berubah."] },
      { title: "Menjalankan impor", items: ["Pilih berkas .csv melalui kontrol File CSV.", "Tekan Pratinjau terlebih dahulu. Periksa jumlah baris siap diimpor dan baris yang dilewati beserta alasan validasinya.", "Tombol Impor personel aktif jika ada minimal satu baris valid. Tekan sekali dan tunggu proses selesai.", "Setelah impor, periksa jumlah berhasil dan data yang dilewati. Hasil baris yang dilewati dapat diunduh sebagai CSV."] },
      { title: "Jika impor gagal sebagian", items: ["Unduh hasil impor jika perlu memeriksa baris yang dilewati dan alasannya.", "Perbaiki file sumber hanya pada baris yang bermasalah, lalu periksa kembali daftar Personel sebelum mengimpor ulang.", "File template dan hasil impor memuat password dalam teks biasa; simpan secara terbatas dan hapus dengan aman setelah tidak diperlukan."] },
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
  if (pathname.startsWith("/keluar-masuk/riwayat/")) return {
    title: "Detail Aktivitas Saya",
    intro: "Halaman ini menampilkan rincian aktivitas keluar-masuk milik akun yang sedang login, termasuk Gate, waktu, tujuan, keperluan, status kembali, dan identitas akun.",
    sections: [
      { title: "Membaca informasi aktivitas", items: ["Nama di bagian atas menunjukkan pemilik aktivitas yang sedang diperiksa.", "Gate dan Waktu menunjukkan lokasi pemindaian serta waktu keluar yang tercatat.", "Status AKTIF berarti aktivitas belum ditutup dengan pemindaian kembali; bagian Detail Kembali baru tersedia setelah aktivitas ditutup.", "Durasi menunjukkan lama aktivitas di luar jika nilainya tersedia."] },
      { title: "Memeriksa detail keluar dan kembali", items: ["Detail Keluar memuat Tujuan dan Keperluan yang dicatat ketika keluar.", "Jika sudah kembali, periksa Gate Kembali dan Durasi Luar pada bagian Detail Kembali.", "Bagian Identitas Akun menunjukkan nama akun dan informasi Personel terkait jika tersedia; akun Keluarga dapat tidak memiliki NRP, pangkat, atau jabatan.", "Tanda strip berarti informasi tersebut tidak tersedia pada catatan yang ditampilkan."] },
      { title: "Kembali dan melaporkan ketidaksesuaian", items: ["Gunakan tombol Kembali untuk kembali ke Riwayat Aktivitas Saya.", "Jika rincian tidak sesuai, catat waktu, Gate, dan informasi aktivitas lalu sampaikan kepada admin.", "Jangan membuat transaksi baru untuk mengganti catatan yang keliru."] },
    ],
    note: "Halaman ini hanya menampilkan aktivitas milik akun yang sedang login; bukan daftar aktivitas seluruh Personel atau Keluarga."
  };
  if (pathname.startsWith("/riwayat/")) return {
    title: "Detail Aktivitas Personel",
    intro: "Halaman ini menampilkan rincian satu aktivitas Personel yang dipilih dari Riwayat Aktivitas administrasi.",
    sections: [
      { title: "Membaca informasi aktivitas", items: ["Nama di bagian atas menunjukkan Personel pemilik aktivitas.", "Gate dan Waktu menunjukkan lokasi pemindaian serta waktu keluar yang tercatat.", "Status AKTIF berarti aktivitas belum ditutup dengan pemindaian kembali; bagian Detail Kembali baru tersedia setelah aktivitas ditutup.", "Durasi menunjukkan lama aktivitas di luar jika nilainya tersedia."] },
      { title: "Memeriksa detail keluar dan kembali", items: ["Detail Keluar memuat Tujuan dan Keperluan yang dicatat ketika Personel keluar.", "Jika sudah kembali, periksa Gate Kembali dan Durasi Luar pada bagian Detail Kembali.", "Identitas Personel menampilkan nama, NRP, pangkat, dan jabatan yang terkait dengan transaksi.", "Tanda strip berarti informasi tersebut tidak tersedia pada catatan yang ditampilkan."] },
      { title: "Tindak lanjut administrasi", items: ["Gunakan tombol Kembali untuk kembali ke Riwayat Aktivitas.", "Jika transaksi tampak keliru, catat nama, NRP, waktu, Gate, dan rincian transaksi lalu sampaikan kepada admin berwenang.", "Jangan membuat transaksi baru untuk memperbaiki transaksi lama tanpa mengikuti prosedur koreksi."] },
    ],
    note: "Halaman ini merupakan detail aktivitas Personel yang dipilih dari daftar administrasi, bukan riwayat pribadi akun Keluarga."
  };
  if (pathname.startsWith("/daftar/")) return {
    title: "Pendaftaran Personel",
    intro: "Formulir ini digunakan calon Personel untuk membuat akun melalui link pendaftaran yang diaktifkan oleh admin.",
    sections: [
      { title: "Memastikan link dan mengisi data", items: ["Sistem memeriksa token link secara otomatis. Jika link tidak valid, kedaluwarsa, atau dinonaktifkan, formulir tidak dapat digunakan.", "NRP wajib 6–12 digit angka.", "Nama wajib 3–100 karakter; Pangkat dan Jabatan wajib diisi dengan maksimal 100 karakter.", "Username harus diawali huruf kecil dan terdiri dari 3–32 karakter huruf kecil, angka, titik, atau garis bawah.", "Password minimal 8 karakter dan maksimal 256 karakter. Isi Konfirmasi Password dengan nilai yang sama."] },
      { title: "Mengirim pendaftaran", items: ["Periksa NRP, nama, pangkat, jabatan, username, dan password sebelum menekan Daftar.", "NRP dan username harus belum digunakan. Jika salah satunya sudah terdaftar, perbaiki data atau hubungi admin.", "Setelah pendaftaran berhasil, data menunggu persetujuan admin; pendaftaran belum berarti akun langsung aktif untuk operasional.", "Jika sudah memiliki akun, gunakan tautan Login di bagian bawah formulir."] },
    ],
    warning: "Gunakan hanya link pendaftaran resmi yang dibagikan satuan. Jangan meneruskan link kepada pihak yang tidak berhak mendaftar."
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

export function PageGuide({ floating = false }: { floating?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const guide = resolveGuide(pathname);
  return (
    <>
      <div className={floating ? "fixed right-4 top-4 z-[60]" : "mb-2 flex justify-end"}>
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
