import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission, ROLE_GROUPS } from "@/lib/permissions"

// GET /api/reports — List reports (scoped by role)
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string; roleGroup: string; businessUnitIds: string[] }

  if (!hasPermission(user.role, "report.view.own") && !hasPermission(user.role, "report.view.all")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const type = searchParams.get("type") || ""
  const status = searchParams.get("status") || ""

  // Build scope filter
  const where: Record<string, unknown> = {}

  // If user can only view own reports, filter by author
  if (!hasPermission(user.role, "report.view.all")) {
    where.authorId = user.id
  }

  // Business unit scope
  const scopeLevel = ROLE_GROUPS[user.role] === "OWNER" ? "global"
    : ROLE_GROUPS[user.role] === "CREW" ? "single"
    : ROLE_GROUPS[user.role] === "DEV" ? "global"
    : "multi"

  if (scopeLevel !== "global" && user.businessUnitIds.length > 0) {
    where.businessUnitId = { in: user.businessUnitIds }
  } else if (scopeLevel === "single" && user.businessUnitIds.length > 0) {
    where.businessUnitId = user.businessUnitIds[0]
  }

  if (type) where.type = type
  if (status) where.status = status

  const [items, total] = await Promise.all([
    prisma.report.findMany({
      where,
      include: {
        businessUnit: { select: { name: true, code: true } },
        author: { select: { name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.report.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  })
}

// POST /api/reports — Submit new report
export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string; roleGroup: string; businessUnitIds: string[] }

  if (!hasPermission(user.role, "report.submit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { title, type, priority, content, businessUnitId: submittedUnitId } = body

    if (!title || !type || !content) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    // Validate type
    const validTypes = ["DAILY_ACTIVITY", "OPERATIONAL_INCIDENT", "MAINTENANCE", "FINANCIAL_SUMMARY"]
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: "Tipe laporan tidak valid" }, { status: 400 })
    }

    // Validate priority
    const validPriorities = ["LOW", "NORMAL", "HIGH", "CRITICAL"]
    const reportPriority = validPriorities.includes(priority) ? priority : "NORMAL"

    // Resolve the business unit: scoped users (CREW/RELIABILITY) are usually
    // linked to exactly one unit, so fill it in from their profile/assignment
    // when the client did not send one (the crew form has no unit picker).
    let businessUnitId = submittedUnitId
    const scopeLevel = ROLE_GROUPS[user.role] === "CREW" ? "single"
      : ROLE_GROUPS[user.role] === "RELIABILITY" ? "multi"
      : "global"

    if (!businessUnitId) {
      if (scopeLevel === "global") {
        return NextResponse.json({ error: "Business unit wajib dipilih" }, { status: 400 })
      }
      const me = await prisma.user.findUnique({
        where: { id: user.id },
        select: {
          employeeProfile: { select: { businessUnitId: true } },
          businessUnitAssignments: { select: { businessUnitId: true } },
        },
      })
      const candidateIds = [
        me?.employeeProfile?.businessUnitId,
        ...(me?.businessUnitAssignments ?? []).map((a) => a.businessUnitId),
      ].filter((v): v is string => Boolean(v))
      const uniqueIds = [...new Set(candidateIds)]
      if (uniqueIds.length === 0) {
        return NextResponse.json(
          { error: "Akun Anda belum terhubung ke business unit. Hubungi admin." },
          { status: 400 }
        )
      }
      if (uniqueIds.length === 1) {
        businessUnitId = uniqueIds[0]
      } else {
        return NextResponse.json({ error: "Business unit wajib dipilih" }, { status: 400 })
      }
    }

    // Scope check: verify businessUnitId is within user's scope
    if (scopeLevel !== "global") {
      if (scopeLevel === "single" && user.businessUnitIds[0] !== businessUnitId) {
        return NextResponse.json({ error: "Akses ditolak: business unit di luar scope" }, { status: 403 })
      }
      if (scopeLevel === "multi" && !user.businessUnitIds.includes(businessUnitId)) {
        return NextResponse.json({ error: "Akses ditolak: business unit di luar scope" }, { status: 403 })
      }
    }

    // Verify business unit exists
    const unit = await prisma.businessUnit.findUnique({ where: { id: businessUnitId } })
    if (!unit) {
      return NextResponse.json({ error: "Business unit tidak ditemukan" }, { status: 404 })
    }

    const report = await prisma.report.create({
      data: {
        title,
        type,
        priority: reportPriority,
        content,
        businessUnitId,
        authorId: user.id,
      },
      include: {
        businessUnit: { select: { name: true } },
      },
    })

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE",
        module: "reports",
        recordType: "Report",
        recordId: report.id,
        newValue: { title, type, businessUnitId },
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    // Create notifications for all privileged roles (Owner, Finance, Dev)
    // These roles have report.view.all or report.review permission. One row
    // per user — read state must stay per-user (no shared broadcast row).
    const privilegedUsers = await prisma.user.findMany({
      where: {
        status: "ACTIVE",
        role: {
          name: { in: ["OWNER", "FINANCE", "DEVELOPER", "DEV"] },
        },
      },
      select: { id: true },
    })

    const notifData = privilegedUsers.map((pu) => ({
      userId: pu.id,
      type: "NEW_REPORT",
      title: `Laporan Baru: ${report.title}`,
      message: `${report.type} • ${report.priority} • ${report.businessUnit.name}`,
      reportId: report.id,
    }))

    if (notifData.length > 0) {
      await prisma.notification.createMany({ data: notifData })
    }

    return NextResponse.json({ success: true, data: report }, { status: 201 })
  } catch (error) {
    console.error("Create report error:", error)
    return NextResponse.json({ error: "Gagal menyimpan laporan" }, { status: 500 })
  }
}
