import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { Prisma } from "@prisma/client"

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
    const { paymentDate, amount: rawAmount, notes } = body

    if (!paymentDate || typeof rawAmount !== "number" || !isFinite(rawAmount) || rawAmount <= 0) {
      return NextResponse.json({ error: "Data pembayaran tidak valid" }, { status: 400 })
    }
    const amount = new Prisma.Decimal(rawAmount)

    // Read the loan and apply the payment inside one serializable transaction:
    // the balance check and the write must see the same snapshot, otherwise two
    // concurrent payments could both pass the check and overpay the loan.
    const { created: payment, updated: updatedLoan, newBalance, newStatus } = await prisma.$transaction(async (tx) => {
      const loan = await tx.employeeLoan.findUnique({ where: { id } })
      if (!loan) {
        throw new PaymentError("Pinjaman tidak ditemukan", 404)
      }

      if (!["APPROVED", "ACTIVE", "PARTIALLY_PAID"].includes(loan.status)) {
        throw new PaymentError("Pinjaman tidak bisa menerima pembayaran dengan status ini", 400)
      }

      if (amount.greaterThan(loan.remainingBalance)) {
        throw new PaymentError("Jumlah pembayaran melebihi sisa balance", 400)
      }

      // Decimal math — no floating point drift
      const newBalance = loan.remainingBalance.sub(amount)
      const newStatus: "PAID" | "PARTIALLY_PAID" = newBalance.isZero() ? "PAID" : "PARTIALLY_PAID"

      const created = await tx.employeeLoanPayment.create({
        data: {
          loanId: id,
          paymentDate: new Date(paymentDate),
          amount,
          notes: notes || null,
          createdById: (session.user as { id: string }).id,
        },
      })
      const updated = await tx.employeeLoan.update({
        where: { id },
        data: {
          remainingBalance: newBalance,
          status: newStatus,
        },
      })
      return { created, updated, newBalance, newStatus }
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    })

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
    if (error instanceof PaymentError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    console.error("Create loan payment error:", error)
    return NextResponse.json({ error: "Gagal menyimpan pembayaran" }, { status: 500 })
  }
}

class PaymentError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}
