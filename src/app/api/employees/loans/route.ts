import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { filterLoanForPrivacy } from "@/lib/scope"
import { getApiUser, getClientIp, getUserAgent } from "@/lib/api-auth"

// GET /api/employees/loans — row-level: employee sees only own, privileged roles see all
export async function GET(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Privileged roles can see all loans; crew can see their own only
  const canViewAllLoans = hasPermission(user.role, "loans.view")

  // Find user's linked employee record (if any)
  const userRecord = await prisma.user.findUnique({
    where: { id: user.id },
    select: { employeeProfile: { select: { id: true } } },
  })
  const userEmployeeId = userRecord?.employeeProfile?.id || null

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const employeeId = searchParams.get("employeeId") || ""
  const status = searchParams.get("status") || ""

  const where: Record<string, unknown> = {}

  // Row-level filtering: non-privileged users can only see their own loans
  if (!canViewAllLoans) {
    if (userEmployeeId) {
      where.employeeId = userEmployeeId
    } else {
      // No linked employee — cannot see any loans
      return NextResponse.json({
        success: true,
        data: { items: [], total: 0, page, pageSize, totalPages: 0 },
      })
    }
  } else {
    // Privileged roles can filter by employeeId if provided
    if (employeeId) where.employeeId = employeeId
  }

  if (status) where.status = status

  const [items, total] = await Promise.all([
    prisma.employeeLoan.findMany({
      where,
      include: {
        employee: { select: { fullName: true, employeeCode: true } },
        createdBy: { select: { name: true } },
        approvedBy: { select: { name: true } },
        payments: { orderBy: { paymentDate: "desc" } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.employeeLoan.count({ where }),
  ])

  // Apply privacy filter — hide amounts for other employees' loans
  const filtered = filterLoanForPrivacy(items, user.role, userEmployeeId)

  return NextResponse.json({
    success: true,
    data: { items: filtered, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  })
}

// POST /api/employees/loans — only privileged roles can create loans
export async function POST(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "loans.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { employeeId, loanDate, principalAmount, installmentAmount, notes } = body

    const principal = Number(principalAmount)
    if (!employeeId || !loanDate || !isFinite(principal) || principal <= 0) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    // Cicilan/bulan sudah dihapus dari UI — simpan pokok sebagai nilai fallback
    // agar kolom database (masih dipakai ekspor/workspace) tetap terisi.
    const installment = installmentAmount != null && installmentAmount !== "" ? Number(installmentAmount) : principal
    if (installment <= 0 || installment > principal) {
      return NextResponse.json({ error: "Cicilan tidak boleh lebih besar dari jumlah pokok" }, { status: 400 })
    }

    // Verify employee exists
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } })
    if (!employee) {
      return NextResponse.json({ error: "Karyawan tidak ditemukan" }, { status: 404 })
    }

    const loan = await prisma.employeeLoan.create({
      data: {
        employeeId,
        loanDate: new Date(loanDate),
        principalAmount: principal,
        installmentAmount: installment,
        remainingBalance: principal,
        status: "PENDING",
        notes: notes || null,
        createdById: user.id,
      },
      include: { employee: { select: { fullName: true, employeeCode: true } } },
    })

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE",
        module: "loans",
        recordType: "EmployeeLoan",
        recordId: loan.id,
        newValue: loan,
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    return NextResponse.json({ success: true, data: loan }, { status: 201 })
  } catch (error) {
    console.error("Create loan error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
