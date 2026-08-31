import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// POST /api/employees/loans/[id]/payments
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "loans.payment.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { paymentDate, amount, notes } = body

    if (!paymentDate || !amount || amount <= 0) {
      return NextResponse.json({ error: "Data pembayaran tidak valid" }, { status: 400 })
    }

    const loan = await prisma.employeeLoan.findUnique({ where: { id } })
    if (!loan) {
      return NextResponse.json({ error: "Pinjaman tidak ditemukan" }, { status: 404 })
    }

    if (!["APPROVED", "ACTIVE", "PARTIALLY_PAID"].includes(loan.status)) {
      return NextResponse.json({ error: "Pinjaman tidak bisa menerima pembayaran dengan status ini" }, { status: 400 })
    }

    if (amount > loan.remainingBalance) {
      return NextResponse.json({ error: "Jumlah pembayaran melebihi sisa balance" }, { status: 400 })
    }

    // Calculate new remaining balance
    const newBalance = Number(loan.remainingBalance) - amount
    const newStatus = newBalance === 0 ? "PAID" : "PARTIALLY_PAID"

    // Use transaction for atomicity
    const [payment, updatedLoan] = await prisma.$transaction([
      prisma.employeeLoanPayment.create({
        data: {
          loanId: id,
          paymentDate: new Date(paymentDate),
          amount,
          notes: notes || null,
          createdById: (session.user as { id: string }).id,
        },
      }),
      prisma.employeeLoan.update({
        where: { id },
        data: {
          remainingBalance: newBalance,
          status: newStatus as "PAID" | "PARTIALLY_PAID",
        },
      }),
    ])

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "CREATE",
        module: "loans",
        recordType: "EmployeeLoanPayment",
        recordId: payment.id,
        newValue: { ...payment, newBalance, newStatus },
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({
      success: true,
      data: { payment, loan: updatedLoan },
    }, { status: 201 })
  } catch (error) {
    console.error("Create loan payment error:", error)
    return NextResponse.json({ error: "Gagal menyimpan pembayaran" }, { status: 500 })
  }
}
