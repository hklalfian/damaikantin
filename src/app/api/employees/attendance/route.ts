import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser, getBusinessUnitScopeFilter, getClientIp, getUserAgent } from "@/lib/api-auth"

// GET /api/employees/attendance
export async function GET(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "attendance.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const employeeId = searchParams.get("employeeId") || ""
  const status = searchParams.get("status") || ""
  const startDate = searchParams.get("startDate") || ""
  const endDate = searchParams.get("endDate") || ""

  // Apply scope filter via employee relation
  const scopeFilter = getBusinessUnitScopeFilter(user)
  const where: Record<string, unknown> = {}

  // For scoped users, filter by employee's businessUnitId
  if (user.scopeLevel !== "global") {
    where.employee = scopeFilter
  }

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
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "attendance.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { employeeId, attendanceDate, clockIn, clockOut, status, notes } = body

    if (!employeeId || !attendanceDate || !status) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    // Scope validation: verify employee's business unit is within scope
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { businessUnitId: true, fullName: true, employeeCode: true },
    })
    if (!employee) {
      return NextResponse.json({ error: "Karyawan tidak ditemukan" }, { status: 404 })
    }
    const scopeFilter = getBusinessUnitScopeFilter(user)
    if (user.scopeLevel !== "global") {
      const allowedUnitIds = user.businessUnitIds
      if (!allowedUnitIds.includes(employee.businessUnitId)) {
        return NextResponse.json({ error: "Anda tidak memiliki akses ke karyawan ini" }, { status: 403 })
      }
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
        createdBy: user.id,
      },
      include: { employee: { select: { fullName: true, employeeCode: true } } },
    })

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE",
        module: "attendance",
        recordType: "Attendance",
        recordId: attendance.id,
        newValue: attendance,
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    return NextResponse.json({ success: true, data: attendance }, { status: 201 })
  } catch (error) {
    console.error("Create attendance error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
