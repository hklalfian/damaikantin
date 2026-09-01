import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser, getClientIp, getUserAgent } from "@/lib/api-auth"

/**
 * Determine attendance status based on clock-in time:
 * - 07:45 to 08:15 → ON_TIME (green)
 * - 08:16 to 08:45 → LATE (yellow)
 * - 08:46 to 09:15 → VERY_LATE (red)
 * - After 09:16 or no clock-in → ABSENT (black)
 */
function getStatusFromClockIn(clockIn: Date): string {
  const hour = clockIn.getHours()
  const minute = clockIn.getMinutes()
  const timeInMinutes = hour * 60 + minute

  if (timeInMinutes < 7 * 60 + 45) return "ON_TIME"
  if (timeInMinutes <= 8 * 60 + 15) return "ON_TIME"
  if (timeInMinutes <= 8 * 60 + 45) return "LATE"
  if (timeInMinutes <= 9 * 60 + 15) return "VERY_LATE"
  return "ABSENT"
}

// GET /api/crew/attendance — Get crew member's attendance for a month
export async function GET(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const month = Number(searchParams.get("month")) || new Date().getMonth() + 1
  const year = Number(searchParams.get("year")) || new Date().getFullYear()

  // Find employee linked to this user
  const employee = await prisma.employee.findUnique({
    where: { linkedUserId: user.id },
    select: { id: true, fullName: true, employeeCode: true, businessUnit: { select: { name: true } } },
  })

  if (!employee) {
    return NextResponse.json({
      success: true,
      data: { records: [], employee: null, summary: { total: 0, onTime: 0, late: 0, veryLate: 0, absent: 0 } },
    })
  }

  // Get all attendance records for this month — use UTC to match stored dates
  const startDate = new Date(Date.UTC(year, month - 1, 1))
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59))

  const records = await prisma.attendance.findMany({
    where: {
      employeeId: employee.id,
      attendanceDate: { gte: startDate, lte: endDate },
    },
    orderBy: { attendanceDate: "asc" },
  })

  // Map to display format with color coding
  const displayRecords = records.map((r) => ({
    date: r.attendanceDate,
    status: r.status,
    clockIn: r.clockIn,
    clockOut: r.clockOut,
    attendanceStatus: r.clockIn ? getStatusFromClockIn(r.clockIn) : r.status,
    notes: r.notes,
  }))

  // Summary
  const summary = {
    total: records.length,
    onTime: displayRecords.filter((r) => r.attendanceStatus === "ON_TIME").length,
    late: displayRecords.filter((r) => r.attendanceStatus === "LATE").length,
    veryLate: displayRecords.filter((r) => r.attendanceStatus === "VERY_LATE").length,
    absent: displayRecords.filter((r) => r.attendanceStatus === "ABSENT" || r.status === "ABSENT").length,
  }

  return NextResponse.json({
    success: true,
    data: { records: displayRecords, employee, summary },
  })
}

// POST /api/crew/attendance — Clock in for today
export async function POST(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Find employee linked to this user
  const employee = await prisma.employee.findUnique({
    where: { linkedUserId: user.id },
    select: { id: true },
  })

  if (!employee) {
    return NextResponse.json({ error: "Profil karyawan tidak ditemukan" }, { status: 404 })
  }

  // Check if already clocked in today — use UTC date to avoid timezone drift
  const now = new Date()
  const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  const todayUtcStr = todayUtc.toISOString().slice(0, 10) // e.g. "2026-09-01"

  const existing = await prisma.attendance.findFirst({
    where: {
      employeeId: employee.id,
      attendanceDate: todayUtc,
    },
  })

  if (existing) {
    // Clock out action
    const body = await request.json().catch(() => ({}))

    if (body.action === "clock_out" && existing.clockOut) {
      return NextResponse.json({ error: "Sudah clock out hari ini" }, { status: 400 })
    }

    if (body.action === "clock_out" && !existing.clockOut) {
      const updated = await prisma.attendance.update({
        where: { id: existing.id },
        data: { clockOut: now },
      })
      return NextResponse.json({ success: true, data: updated })
    }

    return NextResponse.json({ error: "Anda sudah melakukan absensi hari ini", existingId: existing.id }, { status: 400 })
  }

  // Clock in — determine status based on local time
  const clockInTime = now
  const attendanceStatus = getStatusFromClockIn(clockInTime)

  let status: "PRESENT" | "LATE" | "ABSENT" = "PRESENT"
  if (attendanceStatus === "LATE" || attendanceStatus === "VERY_LATE") status = "LATE"
  if (attendanceStatus === "ABSENT") status = "ABSENT"

  const timeStr = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
  const notes = `Absen masuk: ${timeStr} • Status: ${attendanceStatus}`

  const attendance = await prisma.attendance.create({
    data: {
      employeeId: employee.id,
      attendanceDate: todayUtc,
      clockIn: clockInTime,
      status,
      notes,
      createdBy: user.id,
    },
  })

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "CREATE",
      module: "attendance",
      recordType: "Attendance",
      recordId: attendance.id,
      newValue: { employeeId: employee.id, clockIn: clockInTime, status, attendanceStatus },
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
    },
  })

  return NextResponse.json({ success: true, data: attendance })
}
