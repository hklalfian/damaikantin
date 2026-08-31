import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// PUT /api/employees/attendance/[id]
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "attendance.edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { clockIn, clockOut, status, notes } = body

    const existing = await prisma.attendance.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Data absensi tidak ditemukan" }, { status: 404 })
    }

    const attendance = await prisma.attendance.update({
      where: { id },
      data: {
        clockIn: clockIn !== undefined ? (clockIn ? new Date(clockIn) : null) : existing.clockIn,
        clockOut: clockOut !== undefined ? (clockOut ? new Date(clockOut) : null) : existing.clockOut,
        status: status || existing.status,
        notes: notes !== undefined ? notes : existing.notes,
      },
    })

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "UPDATE",
        module: "attendance",
        recordType: "Attendance",
        recordId: attendance.id,
        oldValue: existing,
        newValue: attendance,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: attendance })
  } catch (error) {
    console.error("Update attendance error:", error)
    return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 })
  }
}
