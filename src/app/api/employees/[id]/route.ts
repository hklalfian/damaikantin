import { NextRequest, NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { filterEmployeeForPrivacy } from "@/lib/scope"
import { getApiUser, isBusinessUnitInScope, getClientIp, getUserAgent } from "@/lib/api-auth"

/**
 * Resolve the employee and enforce business-unit scope. Returns the employee
 * or a NextResponse error; callers must check for the error response first.
 */
async function getScopedEmployee(user: Awaited<ReturnType<typeof getApiUser>>, id: string) {
  if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  const employee = await prisma.employee.findUnique({
    where: { id },
    include: { businessUnit: true },
  })
  if (!employee) {
    return { error: NextResponse.json({ error: "Karyawan tidak ditemukan" }, { status: 404 }) }
  }
  if (!isBusinessUnitInScope(user, employee.businessUnitId)) {
    return { error: NextResponse.json({ error: "Anda tidak memiliki akses ke karyawan ini" }, { status: 403 }) }
  }
  return { employee }
}

// GET /api/employees/[id] — View single employee (scoped + salary masked)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!hasPermission(user.role, "employees.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const { employee, error } = await getScopedEmployee(user, id)
  if (error || !employee) return error

  // Mask salary/bonus exactly like the list endpoint: only privileged roles or
  // the employee's own linked account may see financial data.
  const userRecord = await prisma.user.findUnique({
    where: { id: user.id },
    select: { employeeProfile: { select: { id: true } } },
  })
  const userEmployeeId = userRecord?.employeeProfile?.id || null
  const safe = filterEmployeeForPrivacy(
    employee as unknown as Record<string, unknown>,
    user.role,
    userEmployeeId
  )

  return NextResponse.json({ success: true, data: safe })
}

// PATCH /api/employees/[id] — Update employee (e.g. link user account)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!hasPermission(user.role, "employees.edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const { employee, error } = await getScopedEmployee(user, id)
  if (error || !employee) return error

  try {
    const body = await request.json()
    const {
      linkedUserId,
      fullName,
      birthDate,
      joinDate,
      phone,
      address,
      emergencyContact,
      nikKtp,
      nikKk,
      businessUnitId,
      position,
      salary,
      bonus,
      notes,
    } = body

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

    // Profile edit: only provided fields are applied (partial update).
    const data: Prisma.EmployeeUncheckedUpdateInput = { linkedUserId: linkedUserId || null }
    if (fullName !== undefined) {
      if (typeof fullName !== "string" || fullName.trim() === "") {
        return NextResponse.json({ error: "Nama lengkap wajib diisi" }, { status: 400 })
      }
      data.fullName = fullName.trim()
    }
    if (birthDate !== undefined) {
      if (birthDate === null || birthDate === "") {
        data.birthDate = null
      } else if (typeof birthDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
        data.birthDate = new Date(`${birthDate}T00:00:00Z`)
      } else {
        return NextResponse.json({ error: "Format tanggal lahir tidak valid" }, { status: 400 })
      }
    }
    if (joinDate !== undefined) {
      if (typeof joinDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(joinDate)) {
        return NextResponse.json({ error: "Format tanggal bergabung tidak valid" }, { status: 400 })
      }
      data.joinDate = new Date(`${joinDate}T00:00:00Z`)
    }
    if (phone !== undefined) data.phone = phone || null
    if (address !== undefined) data.address = address || null
    if (emergencyContact !== undefined) data.emergencyContact = emergencyContact || null
    if (nikKtp !== undefined) data.nikKtp = nikKtp || null
    if (nikKk !== undefined) data.nikKk = nikKk || null
    if (position !== undefined) {
      if (typeof position !== "string" || position.trim() === "") {
        return NextResponse.json({ error: "Posisi wajib diisi" }, { status: 400 })
      }
      data.position = position.trim()
    }
    if (businessUnitId !== undefined) {
      // Scope validation: verify business unit is within user's scope
      if (!isBusinessUnitInScope(user, businessUnitId)) {
        return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
      }
      const unit = await prisma.businessUnit.findUnique({ where: { id: businessUnitId } })
      if (!unit) {
        return NextResponse.json({ error: "Business unit tidak ditemukan" }, { status: 404 })
      }
      data.businessUnitId = businessUnitId
    }
    if (salary !== undefined) data.salary = salary || null
    if (bonus !== undefined) data.bonus = bonus || null
    if (notes !== undefined) data.notes = notes || null

    const updated = await prisma.employee.update({
      where: { id },
      data,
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
        newValue: JSON.parse(JSON.stringify(data)),
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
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
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!hasPermission(user.role, "employees.archive")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const { employee, error } = await getScopedEmployee(user, id)
  if (error || !employee) return error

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
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
    },
  })

  return NextResponse.json({ success: true, data: updated })
}
