import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/employees/loans
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "loans.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const employeeId = searchParams.get("employeeId") || ""
  const status = searchParams.get("status") || ""

  const where: Record<string, unknown> = {}
  if (employeeId) where.employeeId = employeeId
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

  return NextResponse.json({
    success: true,
    data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  })
}

// POST /api/employees/loans
export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "loans.create")) {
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

    const loan = await prisma.employeeLoan.create({
      data: {
        employeeId,
        loanDate: new Date(loanDate),
        principalAmount,
        installmentAmount,
        remainingBalance: principalAmount,
        status: "PENDING",
        notes: notes || null,
        createdById: (session.user as { id: string }).id,
      },
      include: { employee: { select: { fullName: true, employeeCode: true } } },
    })

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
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
