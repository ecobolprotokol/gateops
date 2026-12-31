import { Skeleton } from "@/components/ui/skeleton";

// Instant navigation skeleton for all authenticated pages under (app). Next.js
// streams this while the server component resolves its data, then swaps in the
// real page. Keeps layout/sidebar visible so navigation feels instant.
export default function AppLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Memuat…">
      {/* Page header */}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      {/* Filter / action row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-2">
          <Skeleton className="h-10 flex-1 max-w-xs rounded-[10px]" />
          <Skeleton className="h-10 w-[180px] rounded-[10px]" />
          <Skeleton className="h-10 w-[150px] rounded-[10px]" />
        </div>
        <Skeleton className="h-10 w-32 rounded-[10px]" />
      </div>

      {/* Content card */}
      <div className="rounded-[10px] border border-border bg-card p-4 sm:p-6">
        <Skeleton className="h-6 w-40" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-center gap-2">
        <Skeleton className="h-9 w-9 rounded-[10px]" />
        <Skeleton className="h-9 w-9 rounded-[10px]" />
        <Skeleton className="h-9 w-9 rounded-[10px]" />
      </div>

      <span className="sr-only">Memuat data…</span>
    </div>
  );
}