import { SkeletonBlock } from "@/components/layout/loading-skeletons"

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-40" />
      </div>

      {/* Attendance card */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
        <div className="flex items-center justify-between mb-3">
          <SkeletonBlock className="h-4 w-40" />
          <SkeletonBlock className="h-9 w-9 rounded-md" />
        </div>
        <SkeletonBlock className="h-7 w-24" />
      </div>

      {/* Financial cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5"
          >
            <div className="flex items-center justify-between mb-3">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-9 w-9 rounded-md" />
            </div>
            <SkeletonBlock className="h-7 w-32" />
          </div>
        ))}
      </div>

      {/* Reports section */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <SkeletonBlock className="h-5 w-48 mb-4" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}
