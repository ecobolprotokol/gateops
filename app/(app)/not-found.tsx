import Link from "next/link";

export default function AppNotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4 text-center">
        <p className="text-5xl font-bold tracking-tight text-text-secondary">404</p>
        <h1 className="text-xl font-semibold">Halaman tidak ditemukan</h1>
        <p className="text-sm text-text-secondary">
          Halaman yang Anda cari mungkin telah dipindahkan atau tidak ada.
        </p>
        <Link
          href="/beranda"
          className="inline-flex h-10 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}