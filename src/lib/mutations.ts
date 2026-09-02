import { revalidateTag } from "next/cache"

/**
 * Central cache invalidation for mutations.
 * Call these after create/update/void operations so cached reads stay fresh.
 *
 * Next 16 note: revalidateTag takes a second "profile" argument controlling
 * how long stale content may still be served. "max" = invalidate immediately.
 */

export function invalidateBusinessUnitsCache(): void {
  revalidateTag("business-units", "max")
}

export function invalidateDashboardStatsCache(): void {
  revalidateTag("dashboard-stats", "max")
}

export function invalidateFinanceCaches(): void {
  revalidateTag("dashboard-stats", "max")
}
