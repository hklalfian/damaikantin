"use server"

import { redirect } from "next/navigation"
import { hasPermission, type Permission, getScopeLevel } from "@/lib/permissions"
import { createPrismaClient } from "@/lib/db"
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

export async function getSession(): Promise<{ user: SessionUser } | null> {
  try {
    const session = await auth()

    if (!session?.user) return null

    return {
      user: {
        id: (session.user as any).id || "",
        email: session.user.email || "",
        name: session.user.name || "",
        role: (session.user as any).role || "",
        roleGroup: (session.user as any).roleGroup || "",
        businessUnitIds: (session.user as any).businessUnitIds || [],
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
    const prisma = createPrismaClient()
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
    await prisma.$disconnect()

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
