import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/reports/[id] — View single report
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string; roleGroup: string; businessUnitIds: string[] }
  const { id } = await params

  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      businessUnit: { select: { name: true, code: true } },
      author: { select: { name: true, role: true } },
      reviewedBy: { select: { name: true } },
    },
  })

  if (!report) {
    return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 })
  }

  // Scope check: can user view this report?
  const canViewAll = hasPermission(user.role, "report.view.all")
  const canViewOwn = hasPermission(user.role, "report.view.own")

  if (!canViewAll) {
    if (!canViewOwn || report.authorId !== user.id) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 })
    }
  }

  return NextResponse.json({ success: true, data: report })
}

// PATCH /api/reports/[id] — Review/update report (Owner only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string }
  const { id } = await params

  if (!hasPermission(user.role, "report.review")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const report = await prisma.report.findUnique({ where: { id } })
  if (!report) {
    return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 })
  }

  try {
    const body = await request.json()
    const { status, reviewNotes } = body

    const validStatuses = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "ACTION_REQUIRED"]
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Status tidak valid" }, { status: 400 })
    }

    const updated = await prisma.report.update({
      where: { id },
      data: {
        status,
        reviewNotes: reviewNotes || null,
        reviewedById: user.id,
        reviewedAt: new Date(),
      },
      include: {
        businessUnit: { select: { name: true } },
        author: { select: { name: true } },
      },
    })

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE",
        module: "reports",
        recordType: "Report",
        recordId: id,
        oldValue: { status: report.status },
        newValue: { status, reviewNotes },
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error("Update report error:", error)
    return NextResponse.json({ error: "Gagal update laporan" }, { status: 500 })
  }
}
