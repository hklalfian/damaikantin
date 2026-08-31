"use server"

import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { hasPermission, type Permission } from "@/lib/permissions"
import { createPrismaClient } from "@/lib/db"
import { auth } from "@/lib/auth"

interface SessionUser {
  id: string
  email: string
  name: string
  role: string
}

export async function getSession(): Promise<{ user: SessionUser } | null> {
  try {
    // Use NextAuth v5's auth() which handles JWE decryption internally
    const session = await auth()

    if (!session?.user) return null

    return {
      user: {
        id: (session.user as any).id || "",
        email: session.user.email || "",
        name: session.user.name || "",
        role: (session.user as any).role || "",
      },
    }
  } catch (err) {
    console.error("[Auth] getSession error:", err)
    return null
  }
}

export async function requireAuth() {
  const session = await getSession()
  if (!session?.user) {
    redirect("/login")
  }
  return session
}

export async function requirePermission(permission: Permission) {
  const session = await requireAuth()
  if (!hasPermission(session.user.role, permission)) {
    throw new Error("Unauthorized")
  }
  return session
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
      status: user.status,
    }
  } catch (err) {
    console.error("[Auth] getCurrentUser error:", err)
    return null
  }
}

export async function hasUserPermission(permission: Permission): Promise<boolean> {
  const user = await getCurrentUser()
  if (!user) return false
  return hasPermission(user.role, permission)
}
