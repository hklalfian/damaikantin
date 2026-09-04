import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission, ROLE_GROUPS, canManageRole } from "@/lib/permissions"
import bcrypt from "bcryptjs"

// GET /api/users — List users (Owner only)
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string }

  if (!hasPermission(user.role, "users.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const search = searchParams.get("search") || ""

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ]
  }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: {
        role: { select: { name: true } },
        businessUnitAssignments: {
          include: { businessUnit: { select: { id: true, name: true, code: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ])

  // Sanitize: never expose passwords
  const safeItems = items.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role.name,
    status: u.status,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
    businessUnits: u.businessUnitAssignments.map((a) => ({
      id: a.businessUnit.id,
      name: a.businessUnit.name,
      code: a.businessUnit.code,
    })),
  }))

  return NextResponse.json({
    success: true,
    data: { items: safeItems, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  })
}

// POST /api/users — Create user (Owner only, with privilege escalation prevention)
export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const actor = session.user as { id: string; role: string; roleGroup: string }

  if (!hasPermission(actor.role, "users.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { email: rawEmail, name, password, role: targetRole, businessUnitIds } = body

    if (!rawEmail || !name || !password || !targetRole) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }
    // Normalize email so case/whitespace variants can't create duplicate-ish accounts
    const email = String(rawEmail).trim().toLowerCase()

    // Privilege escalation prevention
    if (!canManageRole(actor.role, targetRole)) {
      return NextResponse.json({
        error: "Tidak dapat membuat user dengan role yang sama atau lebih tinggi",
      }, { status: 403 })
    }

    // Check email uniqueness
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: "Email sudah digunakan" }, { status: 400 })
    }

    // Find target role
    const role = await prisma.role.findUnique({ where: { name: targetRole } })
    if (!role) {
      return NextResponse.json({ error: "Role tidak ditemukan" }, { status: 400 })
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create user
    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        password: passwordHash,
        roleId: role.id,
      },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        createdAt: true,
      },
    })

    // Assign business units if provided
    if (businessUnitIds && Array.isArray(businessUnitIds) && businessUnitIds.length > 0) {
      // Verify scope: actor can only assign units within their own scope
      const actorScope = ROLE_GROUPS[actor.role]
      if (actorScope !== "OWNER") {
        // Non-owner actors can only assign units they have access to
        const actorAssignments = await prisma.userBusinessUnit.findMany({
          where: { userId: actor.id },
          select: { businessUnitId: true },
        })
        const actorUnitIds = actorAssignments.map((a) => a.businessUnitId)
        const invalidUnits = businessUnitIds.filter((id: string) => !actorUnitIds.includes(id))
        if (invalidUnits.length > 0) {
          return NextResponse.json({
            error: "Tidak dapat assign business unit di luar scope Anda",
          }, { status: 403 })
        }
      }

      await prisma.userBusinessUnit.createMany({
        data: businessUnitIds.map((buId: string) => ({
          userId: newUser.id,
          businessUnitId: buId,
        })),
      })
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: actor.id,
        action: "CREATE",
        module: "users",
        recordType: "User",
        recordId: newUser.id,
        newValue: { email, name, role: targetRole, businessUnitIds },
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: newUser }, { status: 201 })
  } catch (error) {
    console.error("Create user error:", error)
    return NextResponse.json({ error: "Gagal membuat user" }, { status: 500 })
  }
}
