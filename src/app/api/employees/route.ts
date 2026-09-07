import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { filterEmployeeForPrivacy } from "@/lib/scope"
import { getApiUser, getBusinessUnitScopeFilter, isBusinessUnitInScope, getClientIp, getUserAgent } from "@/lib/api-auth"

// GET /api/employees — salary/bonus masked for non-privileged roles
export async function GET(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "employees.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // Find user's linked employee record
  const userRecord = await prisma.user.findUnique({
    where: { id: user.id },
    select: { employeeProfile: { select: { id: true } } },
  })
  const userEmployeeId = userRecord?.employeeProfile?.id || null

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const search = searchParams.get("search") || ""
  const businessUnitId = searchParams.get("businessUnitId") || ""
  const employmentStatus = searchParams.get("employmentStatus") || ""

  // Apply scope filter — scoped users only see their business units' employees
  const scopeFilter = getBusinessUnitScopeFilter(user)
  const where: Record<string, unknown> = { ...scopeFilter }
  if (search) {
    where.OR = [
      { fullName: { contains: search, mode: "insensitive" } },
      { employeeCode: { contains: search, mode: "insensitive" } },
      { position: { contains: search, mode: "insensitive" } },
    ]
  }
  if (businessUnitId) {
    if (!isBusinessUnitInScope(user, businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
    }
    where.businessUnitId = businessUnitId
  }
  if (employmentStatus) where.employmentStatus = employmentStatus

  const [items, total] = await Promise.all([
    prisma.employee.findMany({
      where,
      include: { businessUnit: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.employee.count({ where }),
  ])

  // Apply privacy filter — hide salary/bonus for other employees
  const filtered = items.map((emp) =>
    filterEmployeeForPrivacy(emp as unknown as Record<string, unknown>, user.role, userEmployeeId)
  )

  return NextResponse.json({
    success: true,
    data: { items: filtered, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  })
}

// POST /api/employees
export async function POST(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "employees.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { employeeCode, fullName, phone, address, birthDate, joinDate, businessUnitId, position, role: empRole, employmentStatus, emergencyContact, nikKtp, nikKk, notes, salary, bonus, linkedUserId } = body

    if (!employeeCode || !fullName || !joinDate || !businessUnitId || !position) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    // Scope validation: verify business unit is within user's scope
    if (!isBusinessUnitInScope(user, businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
    }

    const existing = await prisma.employee.findUnique({ where: { employeeCode } })
    if (existing) {
      return NextResponse.json({ error: "Kode employee sudah ada" }, { status: 400 })
    }

    // Verify linked user exists if provided
    if (linkedUserId) {
      const linkedUser = await prisma.user.findUnique({ where: { id: linkedUserId } })
      if (!linkedUser) {
        return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 })
      }
      // Check if user already linked to another employee
      const existingLink = await prisma.employee.findUnique({ where: { linkedUserId } })
      if (existingLink) {
        return NextResponse.json({ error: "User sudah terhubung ke karyawan lain" }, { status: 400 })
      }
    }

    const employee = await prisma.employee.create({
      data: {
        employeeCode,
        fullName,
        phone: phone || null,
        address: address || null,
        birthDate: birthDate ? new Date(birthDate) : null,
        joinDate: new Date(joinDate),
        businessUnitId,
        position,
        role: empRole || position,
        employmentStatus: employmentStatus || "ACTIVE",
        emergencyContact: emergencyContact || null,
        nikKtp: nikKtp || null,
        nikKk: nikKk || null,
        notes: notes || null,
        salary: salary || null,
        bonus: bonus || null,
        linkedUserId: linkedUserId || null,
      },
      include: { businessUnit: true },
    })

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE",
        module: "employees",
        recordType: "Employee",
        recordId: employee.id,
        newValue: employee,
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    return NextResponse.json({ success: true, data: employee }, { status: 201 })
  } catch (error) {
    console.error("Create employee error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
