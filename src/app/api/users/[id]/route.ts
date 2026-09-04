import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission, canManageRole } from "@/lib/permissions"
import { getApiUser, getClientIp, getUserAgent } from "@/lib/api-auth"
import bcrypt from "bcryptjs"

// GET /api/users/[id] — View single user
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "users.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: {
      role: { select: { id: true, name: true } },
      businessUnitAssignments: {
        include: { businessUnit: { select: { id: true, name: true, code: true } } },
      },
    },
  })

  if (!targetUser) {
    return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 })
  }

  return NextResponse.json({
    success: true,
    data: {
      id: targetUser.id,
      email: targetUser.email,
      name: targetUser.name,
      role: targetUser.role.name,
      roleId: targetUser.role.id,
      status: targetUser.status,
      lastLoginAt: targetUser.lastLoginAt,
      createdAt: targetUser.createdAt,
      businessUnits: targetUser.businessUnitAssignments.map((a) => ({
        id: a.businessUnit.id,
        name: a.businessUnit.name,
        code: a.businessUnit.code,
      })),
    },
  })
}

// PATCH /api/users/[id] — Update user (email, name, password, role, status)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "users.edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  })

  if (!targetUser) {
    return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 })
  }

  // Prevent editing an account whose role is above the actor's own level
  // (e.g. FINANCE must not change an OWNER's email/password/status).
  if (id !== user.id && !canManageRole(user.role, targetUser.role.name)) {
    return NextResponse.json(
      { error: "Tidak dapat mengelola user dengan role tersebut" },
      { status: 403 }
    )
  }

  try {
    const body = await request.json()
    const { email: rawEmail, name, password, role: targetRole, status } = body
    const email = rawEmail ? String(rawEmail).trim().toLowerCase() : undefined

    const updates: Record<string, unknown> = {}
    const oldValue: Record<string, unknown> = {
      email: targetUser.email,
      name: targetUser.name,
      role: targetUser.role.name,
      status: targetUser.status,
    } as Record<string, unknown>

    // Update email
    if (email && email !== targetUser.email) {
      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing && existing.id !== id) {
        return NextResponse.json({ error: "Email sudah digunakan" }, { status: 400 })
      }
      updates.email = email
    }

    // Update name
    if (name && name !== targetUser.name) {
      updates.name = name
    }

    // Update password
    if (password && password.length >= 6) {
      updates.password = await bcrypt.hash(password, 12)
      oldValue.password = "[redacted]"
    }

    // Update role (with privilege escalation prevention)
    if (targetRole && targetRole !== targetUser.role.name) {
      if (!canManageRole(user.role, targetRole)) {
        return NextResponse.json(
          { error: "Tidak dapat mengubah role ke level yang sama atau lebih tinggi" },
          { status: 403 }
        )
      }
      const newRole = await prisma.role.findUnique({ where: { name: targetRole } })
      if (!newRole) {
        return NextResponse.json({ error: "Role tidak ditemukan" }, { status: 400 })
      }
      updates.roleId = newRole.id
    }

    // Update status
    if (status && status !== targetUser.status) {
      if (!["ACTIVE", "DISABLED"].includes(status)) {
        return NextResponse.json({ error: "Status tidak valid" }, { status: 400 })
      }
      // Prevent self-disabling
      if (id === user.id && status === "DISABLED") {
        return NextResponse.json({ error: "Tidak dapat menonaktifkan akun sendiri" }, { status: 400 })
      }
      updates.status = status
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updates,
      include: { role: { select: { name: true } } },
    })

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE",
        module: "users",
        recordType: "User",
        recordId: id,
        oldValue: oldValue as Record<string, unknown> as object,
        newValue: {
          email: updated.email,
          name: updated.name,
          role: updated.role.name,
          status: updated.status,
          passwordChanged: !!password,
        },
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        id: updated.id,
        email: updated.email,
        name: updated.name,
        role: updated.role.name,
        status: updated.status,
      },
    })
  } catch (error) {
    console.error("Update user error:", error)
    return NextResponse.json({ error: "Gagal mengupdate user" }, { status: 500 })
  }
}
