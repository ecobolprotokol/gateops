import { Skeleton } from "@/components/ui/skeleton";

// Instant skeleton for public/auth pages (login, setup, registrations) and the
// root redirect. These are lightweight client forms, so a compact skeleton is
// enough; content streams in immediately.
export default function RootLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4" role="status" aria-label="Memuat…">
      <div className="w-full max-w-sm space-y-4">
        <Skeleton className="mx-auto h-12 w-12 rounded-full" />
        <Skeleton className="h-6 w-3/4 mx-auto" />
        <Skeleton className="h-10 w-full rounded-[10px]" />
        <Skeleton className="h-10 w-full rounded-[10px]" />
        <Skeleton className="h-10 w-full rounded-[10px]" />
      </div>
      <span className="sr-only">Memuat…</span>
    </div>
  );
}