import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/employees/[id] — View single employee
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string }
  if (!hasPermission(user.role, "employees.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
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

// PATCH /api/employees/[id] — Update employee (e.g. link user account)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string }
  if (!hasPermission(user.role, "employees.edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const employee = await prisma.employee.findUnique({ where: { id } })
  if (!employee) {
    return NextResponse.json({ error: "Karyawan tidak ditemukan" }, { status: 404 })
  }

  try {
    const body = await request.json()
    const { linkedUserId } = body

    // If linking a user, verify the user exists and isn't already linked
    if (linkedUserId) {
      const linkedUser = await prisma.user.findUnique({ where: { id: linkedUserId } })
      if (!linkedUser) {
        return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 })
      }
      const existingLink = await prisma.employee.findUnique({ where: { linkedUserId } })
      if (existingLink && existingLink.id !== id) {
        return NextResponse.json({ error: "User sudah terhubung ke karyawan lain" }, { status: 400 })
      }
    }

    const updated = await prisma.employee.update({
      where: { id },
      data: { linkedUserId: linkedUserId || null },
      include: { businessUnit: true },
    })

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE",
        module: "employees",
        recordType: "Employee",
        recordId: id,
        oldValue: employee,
        newValue: { linkedUserId },
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error("Update employee error:", error)
    return NextResponse.json({ error: "Gagal mengupdate data" }, { status: 500 })
  }
}

// DELETE /api/employees/[id] — Archive/delete employee (privileged roles only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string }
  if (!hasPermission(user.role, "employees.archive")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const employee = await prisma.employee.findUnique({ where: { id } })
  if (!employee) {
    return NextResponse.json({ error: "Karyawan tidak ditemukan" }, { status: 404 })
  }

  // Check for active loans
  const activeLoans = await prisma.employeeLoan.count({
    where: {
      employeeId: id,
      status: { in: ["ACTIVE", "PARTIALLY_PAID", "APPROVED", "PENDING"] },
    },
  })

  if (activeLoans > 0) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus karyawan yang memiliki pinjaman aktif" },
      { status: 400 }
    )
  }

  // Soft delete: set employment status to INACTIVE instead of hard delete
  // This preserves data integrity for historical records
  const updated = await prisma.employee.update({
    where: { id },
    data: { employmentStatus: "INACTIVE" },
    include: { businessUnit: true },
  })

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "DELETE",
      module: "employees",
      recordType: "Employee",
      recordId: id,
      oldValue: employee,
      newValue: { employmentStatus: "INACTIVE" },
      ipAddress: request.headers.get("x-forwarded-for"),
      userAgent: request.headers.get("user-agent"),
    },
  })

  return NextResponse.json({ success: true, data: updated })
}
