import { z } from "zod";

export const usernameSchema = z.string().regex(/^[a-z][a-z0-9._]{2,31}$/, "Username tidak valid");

export const passwordSchema = z.string().min(1, "Password wajib diisi").max(256, "Password maksimal 256 karakter");

export const nrpSchema = z.string().regex(/^[0-9]{6,12}$/, "NRP harus 6-12 digit angka");

export const namaSchema = z.string().min(3, "Nama minimal 3 karakter").max(100, "Nama maksimal 100 karakter");

export const pangkatSchema = z.string().min(1, "Pangkat wajib diisi").max(100, "Pangkat maksimal 100 karakter");

export const jabatanSchema = z.string().min(1, "Jabatan wajib diisi").max(100, "Jabatan maksimal 100 karakter");

export const gateNameSchema = z.string().min(3, "Nama minimal 3 karakter").max(100, "Nama maksimal 100 karakter");

export const gateLocationSchema = z.string().min(1, "Lokasi wajib diisi").max(200, "Lokasi maksimal 200 karakter");

export const tujuanSchema = z.string().min(1, "Tujuan wajib diisi").max(150, "Tujuan maksimal 150 karakter");

export const keperluanSchema = z.string().min(1, "Keperluan wajib diisi").max(255, "Keperluan maksimal 255 karakter");

export const qrTokenSchema = z.string().length(43, "Token QR tidak valid");

export const csvRowSchema = z.object({
  nrp: nrpSchema,
  nama: namaSchema,
  pangkat: pangkatSchema,
  jabatan: jabatanSchema,
  username: usernameSchema,
  password: passwordSchema,
});

export type CsvRow = z.infer<typeof csvRowSchema>;

export const ROLES = ["SUPER_ADMIN", "KOMANDAN", "PERSONEL", "PERSIT"] as const;
export const ACCOUNT_STATUSES = ["AKTIF", "NONAKTIF"] as const;
export const APPROVAL_STATUSES = ["MENUNGGU", "DISETUJUI"] as const;
export const GATE_STATUSES = ["AKTIF", "NONAKTIF"] as const;
export const ACTIVITY_STATUSES = ["AKTIF", "SELESAI"] as const;
export const GPS_PERMISSION_STATES = ["GRANTED", "DENIED"] as const;
export const PERSIT_LINK_STATUSES = ["MENUNGGU", "DISETUJUI", "DITOLAK"] as const;

export const ERROR_CODES = {
  VALIDATION_FAILED: "VALIDATION_FAILED",
  FORM_INCOMPLETE: "FORM_INCOMPLETE",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  FORBIDDEN: "FORBIDDEN",
  MUST_CHANGE_PASSWORD: "MUST_CHANGE_PASSWORD",
  ACCOUNT_INACTIVE: "ACCOUNT_INACTIVE",
  ACCOUNT_PENDING: "ACCOUNT_PENDING",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  TRANSACTION_IN_PROGRESS: "TRANSACTION_IN_PROGRESS",
  INVALID_QR: "INVALID_QR",
  GATE_INACTIVE: "GATE_INACTIVE",
  REGISTRATION_CLOSED: "REGISTRATION_CLOSED",
  NOT_OUT: "NOT_OUT",
  REPORT_TOO_LARGE: "REPORT_TOO_LARGE",
  IMPORT_TOO_LARGE: "IMPORT_TOO_LARGE",
  RATE_LIMITED: "RATE_LIMITED",
  TRANSACTION_FAILED: "TRANSACTION_FAILED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export const ERROR_MESSAGES = {
  [ERROR_CODES.VALIDATION_FAILED]: "Input tidak valid",
  [ERROR_CODES.FORM_INCOMPLETE]: "Tujuan dan keperluan wajib diisi.",
  [ERROR_CODES.UNAUTHENTICATED]: "Sesi tidak valid. Silakan login kembali.",
  [ERROR_CODES.SESSION_EXPIRED]: "Sesi berakhir. Silakan login kembali.",
  [ERROR_CODES.FORBIDDEN]: "Anda tidak memiliki akses ke fitur ini.",
  [ERROR_CODES.MUST_CHANGE_PASSWORD]: "Wajib ganti password sebelum melanjutkan.",
  [ERROR_CODES.ACCOUNT_INACTIVE]: "Akun tidak aktif. Hubungi Super Admin.",
  [ERROR_CODES.ACCOUNT_PENDING]: "Pendaftaran Anda menunggu persetujuan Super Admin.",
  [ERROR_CODES.NOT_FOUND]: "Data tidak ditemukan.",
  [ERROR_CODES.CONFLICT]: "Data sudah ada.",
  [ERROR_CODES.TRANSACTION_IN_PROGRESS]: "Transaksi lain untuk personel yang sama sedang berjalan.",
  [ERROR_CODES.INVALID_QR]: "QR gate tidak valid atau tidak dikenal. Silakan pindai lagi.",
  [ERROR_CODES.GATE_INACTIVE]: "Gate sedang NONAKTIF. Transaksi tidak dapat diproses.",
  [ERROR_CODES.REGISTRATION_CLOSED]: "Pendaftaran sedang ditutup. Hubungi Super Admin.",
  [ERROR_CODES.NOT_OUT]: "Personel tidak sedang DI LUAR.",
  [ERROR_CODES.REPORT_TOO_LARGE]: "Data melebihi 5.000 baris. Persempit filter.",
  [ERROR_CODES.IMPORT_TOO_LARGE]: "Berkas melebihi 500 baris.",
  [ERROR_CODES.RATE_LIMITED]: "Terlalu banyak permintaan dalam waktu singkat.",
  [ERROR_CODES.TRANSACTION_FAILED]: "Transaksi dibatalkan seluruhnya.",
  [ERROR_CODES.INTERNAL_ERROR]: "Terjadi kesalahan. Silakan coba lagi.",
} as const;

export function getErrorMessage(code: string): string {
  return ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] ?? "Terjadi kesalahan. Silakan coba lagi.";
}

export const SESSION_COOKIE_NAME = "gateops_session";
export const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;
export const IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000;
export const GPS_INTERVAL_MS = 2 * 60 * 1000;
export const GPS_ACTIVE_THRESHOLD_MS = 3 * 60 * 1000;
export const POLLING_INTERVAL_MS = 15 * 1000;
export const MAX_REPORT_ROWS = 5000;
export const MAX_REPORT_DAYS = 31;
export const MAX_CSV_ROWS = 500;
export const PAGE_SIZE = 25;