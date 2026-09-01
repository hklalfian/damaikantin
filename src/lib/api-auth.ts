import { auth } from "@/lib/auth"
import { getScopeLevel } from "@/lib/permissions"
import { getScopeFilter, isWithinScope } from "@/lib/scope"

export interface ApiUser {
  id: string
  email: string
  name: string
  role: string
  roleGroup: string
  businessUnitIds: string[]
  scopeLevel: ReturnType<typeof getScopeLevel>
}

/**
 * Get the authenticated user from the API request session.
 * Returns null if not authenticated.
 */
export async function getApiUser(): Promise<ApiUser | null> {
  const session = await auth()
  if (!session?.user) return null

  const su = session.user as {
    id: string
    email: string
    name: string
    role: string
    roleGroup: string
    businessUnitIds: string[]
  }

  return {
    id: su.id,
    email: su.email,
    name: su.name,
    role: su.role,
    roleGroup: su.roleGroup,
    businessUnitIds: su.businessUnitIds || [],
    scopeLevel: getScopeLevel(su.role),
  }
}

/**
 * Get a Prisma where clause for business-unit-scoped queries.
 * For global scope, returns {} (no filter).
 * For scoped roles, filters by businessUnitId.
 */
export function getBusinessUnitScopeFilter(user: ApiUser): Record<string, unknown> {
  return getScopeFilter(user)
}

/**
 * Verify that a specific business unit ID is within the user's scope.
 */
export function isBusinessUnitInScope(user: ApiUser, businessUnitId: string): boolean {
  return isWithinScope(user, businessUnitId)
}

/**
 * Merge scope filter with additional where conditions.
 */
export function scopedWhere(
  user: ApiUser,
  additional: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    ...additional,
    ...getBusinessUnitScopeFilter(user),
  }
}

/**
 * Get client IP from request headers.
 */
export function getClientIp(request: { headers: Headers }): string | null {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    null
  )
}

/**
 * Get user agent from request headers.
 */
export function getUserAgent(request: { headers: Headers }): string | null {
  return request.headers.get("user-agent")
}
