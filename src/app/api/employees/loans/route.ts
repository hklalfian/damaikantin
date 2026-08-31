import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { canViewAllFinancialData, filterLoanForPrivacy } from "@/lib/scope"

// GET /api/employees/loans — row-level: employee sees only own, privileged roles see all
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string }

  // Must have loans.view or attendance.view (crew has attendance.view)
  const canViewLoans = hasPermission(user.role, "loans.view")
  const canViewAttendance = hasPermission(user.role, "attendance.view")

  if (!canViewLoans && !canViewAttendance) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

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
  if (!canViewAllFinancialData(user.role)) {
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
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { id: string; role: string }

  if (!hasPermission(user.role, "loans.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { employeeId, loanDate, principalAmount, installmentAmount, notes } = body

    if (!employeeId || !loanDate || !principalAmount || !installmentAmount) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    if (principalAmount <= 0 || installmentAmount <= 0) {
      return NextResponse.json({ error: "Jumlah harus lebih dari 0" }, { status: 400 })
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
        principalAmount,
        installmentAmount,
        remainingBalance: principalAmount,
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
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: loan }, { status: 201 })
  } catch (error) {
    console.error("Create loan error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
