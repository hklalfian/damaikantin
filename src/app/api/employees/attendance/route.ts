import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/employees/attendance
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "attendance.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const employeeId = searchParams.get("employeeId") || ""
  const status = searchParams.get("status") || ""
  const startDate = searchParams.get("startDate") || ""
  const endDate = searchParams.get("endDate") || ""

  const where: Record<string, unknown> = {}
  if (employeeId) where.employeeId = employeeId
  if (status) where.status = status
  if (startDate || endDate) {
    const dateFilter: Record<string, Date> = {}
    if (startDate) dateFilter.gte = new Date(startDate)
    if (endDate) dateFilter.lte = new Date(endDate)
    where.attendanceDate = dateFilter
  }

  const [items, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      include: {
        employee: { select: { fullName: true, employeeCode: true, businessUnitId: true } },
        createdByUser: { select: { name: true } },
      },
      orderBy: { attendanceDate: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.attendance.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  })
}

// POST /api/employees/attendance
export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "attendance.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { employeeId, attendanceDate, clockIn, clockOut, status, notes } = body

    if (!employeeId || !attendanceDate || !status) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    // Check for duplicate
    const existing = await prisma.attendance.findUnique({
      where: { employeeId_attendanceDate: { employeeId, attendanceDate: new Date(attendanceDate) } },
    })

    if (existing) {
      return NextResponse.json({ error: "Absensi untuk tanggal ini sudah ada" }, { status: 400 })
    }

    const attendance = await prisma.attendance.create({
      data: {
        employeeId,
        attendanceDate: new Date(attendanceDate),
        clockIn: clockIn ? new Date(clockIn) : null,
        clockOut: clockOut ? new Date(clockOut) : null,
        status,
        notes: notes || null,
        createdBy: (session.user as { id: string }).id,
      },
      include: { employee: { select: { fullName: true, employeeCode: true } } },
    })

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "CREATE",
        module: "attendance",
        recordType: "Attendance",
        recordId: attendance.id,
        newValue: attendance,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: attendance }, { status: 201 })
  } catch (error) {
    console.error("Create attendance error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
