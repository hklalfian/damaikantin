/**
 * Shared loading skeletons built with the same design tokens as the app
 * (bg-[var(--card)], bg-[var(--muted)], border-[var(--border)]) so the
 * visual language stays identical while content streams in.
 */

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-[var(--muted)] ${className}`} />
}

export function DashboardLoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="space-y-2">
        <SkeletonBlock className="h-8 w-64" />
        <SkeletonBlock className="h-4 w-40" />
      </div>

      {/* KPI cards row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5"
          >
            <div className="flex items-center justify-between mb-3">
              <SkeletonBlock className="h-4 w-28" />
              <SkeletonBlock className="h-9 w-9 rounded-md" />
            </div>
            <SkeletonBlock className="h-7 w-36" />
          </div>
        ))}
      </div>

      {/* Chart + streams row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <SkeletonBlock className="h-5 w-40 mb-4" />
          <SkeletonBlock className="h-64 w-full" />
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <SkeletonBlock className="h-5 w-40 mb-4" />
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-12 w-full" />
            ))}
          </div>
        </div>
      </div>

      {/* Summary cards row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <SkeletonBlock className="h-3 w-20" />
              <SkeletonBlock className="h-7 w-7 rounded-md" />
            </div>
            <SkeletonBlock className="h-5 w-16" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function TableLoadingSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <SkeletonBlock className="h-8 w-48" />
          <SkeletonBlock className="h-4 w-32" />
        </div>
        <SkeletonBlock className="h-10 w-40 rounded-md" />
      </div>

      {/* Filters */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <SkeletonBlock className="h-8 flex-1 min-w-[200px]" />
          <SkeletonBlock className="h-8 w-44" />
          <SkeletonBlock className="h-8 w-36" />
          <SkeletonBlock className="h-8 w-20" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
        <div className="divide-y divide-[var(--border)]">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              <SkeletonBlock className="h-4 w-20" />
              <SkeletonBlock className="h-4 w-44 flex-1" />
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
