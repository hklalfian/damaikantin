"use server"

import { cache } from "react"
import { redirect } from "next/navigation"
import { hasPermission, type Permission, getScopeLevel, ROLE_GROUPS } from "@/lib/permissions"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"

interface SessionUser {
  id: string
  email: string
  name: string
  role: string
  roleGroup: string
  businessUnitIds: string[]
}

export interface ScopedUser extends SessionUser {
  scopeLevel: ReturnType<typeof getScopeLevel>
}

/**
 * Resolve the authenticated user, always re-validated against the database.
 *
 * Because sessions are stateless JWTs, role changes / business-unit
 * reassignments / disabling an account would otherwise only take effect after
 * the token expires. Fetching the user fresh on every protected read keeps
 * revocation and role changes immediate. One indexed PK lookup per request is
 * a cheap price for correct authorization.
 */
// Transient Prisma errors (pool timeout / connection reset) that should be
// retried once before treating the user as logged out — otherwise a brief DB
// hiccup bounces everyone to /login.
function isRetryablePrismaError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code
  return code === "P2024" || code === "P1008" || code === "P1001"
}

async function findActiveUserInner(id: string) {
  const attempt = () =>
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        role: { select: { name: true } },
        businessUnitAssignments: { select: { businessUnitId: true } },
      },
    })

  try {
    return await attempt()
  } catch (err) {
    // One retry after a short pause for transient pool/connection failures.
    if (isRetryablePrismaError(err)) {
      await new Promise((r) => setTimeout(r, 750))
      return attempt()
    }
    throw err
  }
}

// Memoized per request: the dashboard layout and the page both call
// getSession() while rendering the same request, which previously ran this
// DB lookup twice. React cache() scopes the result to a single server
// request, so the second caller reuses the same resolved user — no extra
// round-trip to the database.
const findActiveUser = cache(findActiveUserInner)

export async function getSession(): Promise<{ user: SessionUser } | null> {
  try {
    const session = await auth()
    const tokenUser = session?.user as unknown as SessionUser | undefined
    if (!session?.user || !tokenUser?.id) return null

    const user = await findActiveUser(tokenUser.id)

    if (!user || user.status === "DISABLED") return null

    const role = user.role.name
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role,
        roleGroup: ROLE_GROUPS[role] || role,
        businessUnitIds: user.businessUnitAssignments.map((a) => a.businessUnitId),
      },
    }
  } catch (err) {
    console.error("[Auth] getSession error:", err)
    return null
  }
}

export async function requireAuth(): Promise<ScopedUser> {
  const session = await getSession()
  if (!session?.user) {
    redirect("/login")
  }
  return {
    ...session.user,
    scopeLevel: getScopeLevel(session.user.role),
  }
}

export async function requirePermission(permission: Permission): Promise<ScopedUser> {
  const user = await requireAuth()
  if (!hasPermission(user.role, permission)) {
    throw new Error("Unauthorized")
  }
  return user
}

export async function getCurrentUser() {
  const session = await getSession()
  if (!session?.user) return null

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
        businessUnitAssignments: {
          include: { businessUnit: { select: { id: true, name: true, code: true } } },
        },
      },
    })

    if (!user) return null

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.name,
      permissions: user.role.rolePermissions.map((rp) => rp.permission.name),
      businessUnits: user.businessUnitAssignments.map((a) => ({
        id: a.businessUnit.id,
        name: a.businessUnit.name,
        code: a.businessUnit.code,
      })),
      status: user.status,
    }
  } catch (err) {
    console.error("[Auth] getCurrentUser error:", err)
    return null
  }
}

export async function hasUserPermission(permission: Permission): Promise<boolean> {
  const user = await getSession()
  if (!user) return false
  return hasPermission(user.user.role, permission)
}
