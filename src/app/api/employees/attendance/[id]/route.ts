import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser, isBusinessUnitInScope, getClientIp, getUserAgent } from "@/lib/api-auth"

// PUT /api/employees/attendance/[id]
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "attendance.edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { clockIn, clockOut, status, notes } = body

    const existing = await prisma.attendance.findUnique({
      where: { id },
      include: { employee: { select: { businessUnitId: true } } },
    })
    if (!existing) {
      return NextResponse.json({ error: "Data absensi tidak ditemukan" }, { status: 404 })
    }

    // Scoped users may only edit attendance of employees in their own units
    if (!isBusinessUnitInScope(user, existing.employee.businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke data absensi ini" }, { status: 403 })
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
        userId: user.id,
        action: "UPDATE",
        module: "attendance",
        recordType: "Attendance",
        recordId: attendance.id,
        oldValue: existing,
        newValue: attendance,
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    return NextResponse.json({ success: true, data: attendance })
  } catch (error) {
    console.error("Update attendance error:", error)
    return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 })
  }
}
