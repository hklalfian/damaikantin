import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/employees
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "employees.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const search = searchParams.get("search") || ""
  const businessUnitId = searchParams.get("businessUnitId") || ""
  const employmentStatus = searchParams.get("employmentStatus") || ""

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { fullName: { contains: search, mode: "insensitive" } },
      { employeeCode: { contains: search, mode: "insensitive" } },
      { position: { contains: search, mode: "insensitive" } },
    ]
  }
  if (businessUnitId) where.businessUnitId = businessUnitId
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

  return NextResponse.json({
    success: true,
    data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  })
}

// POST /api/employees
export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "employees.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { employeeCode, fullName, phone, address, birthDate, joinDate, businessUnitId, position, role: empRole, employmentStatus, emergencyContact, notes } = body

    if (!employeeCode || !fullName || !joinDate || !businessUnitId || !position) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    const existing = await prisma.employee.findUnique({ where: { employeeCode } })
    if (existing) {
      return NextResponse.json({ error: "Kode employee sudah ada" }, { status: 400 })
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
        notes: notes || null,
      },
      include: { businessUnit: true },
    })

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "CREATE",
        module: "employees",
        recordType: "Employee",
        recordId: employee.id,
        newValue: employee,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: employee }, { status: 201 })
  } catch (error) {
    console.error("Create employee error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
