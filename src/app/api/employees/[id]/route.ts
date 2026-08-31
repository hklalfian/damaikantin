import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/employees/[id]
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const employee = await prisma.employee.findUnique({
    where: { id },
    include: { businessUnit: true },
  })

  if (!employee) {
    return NextResponse.json({ error: "Karyawan tidak ditemukan" }, { status: 404 })
  }

  return NextResponse.json({ success: true, data: employee })
}

// PUT /api/employees/[id]
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "employees.edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { fullName, phone, address, birthDate, joinDate, businessUnitId, position, role: empRole, employmentStatus, emergencyContact, notes } = body

    const existing = await prisma.employee.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Karyawan tidak ditemukan" }, { status: 404 })
    }

    const employee = await prisma.employee.update({
      where: { id },
      data: {
        fullName: fullName || existing.fullName,
        phone: phone || existing.phone,
        address: address || existing.address,
        birthDate: birthDate ? new Date(birthDate) : existing.birthDate,
        joinDate: joinDate ? new Date(joinDate) : existing.joinDate,
        businessUnitId: businessUnitId || existing.businessUnitId,
        position: position || existing.position,
        role: empRole || existing.role,
        employmentStatus: employmentStatus || existing.employmentStatus,
        emergencyContact: emergencyContact || existing.emergencyContact,
        notes: notes || existing.notes,
      },
      include: { businessUnit: true },
    })

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "UPDATE",
        module: "employees",
        recordType: "Employee",
        recordId: employee.id,
        oldValue: existing,
        newValue: employee,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: employee })
  } catch (error) {
    console.error("Update employee error:", error)
    return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 })
  }
}
