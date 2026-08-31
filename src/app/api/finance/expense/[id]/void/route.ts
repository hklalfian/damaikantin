import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// POST /api/finance/expense/[id]/void
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "finance.expense.void")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params

    const expense = await prisma.expense.findUnique({ where: { id } })
    if (!expense) {
      return NextResponse.json({ error: "Data pengeluaran tidak ditemukan" }, { status: 404 })
    }

    if (expense.status === "VOIDED") {
      return NextResponse.json({ error: "Data sudah di-void" }, { status: 400 })
    }

    const updated = await prisma.expense.update({
      where: { id },
      data: { status: "VOIDED" },
    })

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "VOID",
        module: "finance",
        recordType: "Expense",
        recordId: expense.id,
        oldValue: { status: expense.status, amount: expense.amount },
        newValue: { status: "VOIDED" },
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error("Void expense error:", error)
    return NextResponse.json({ error: "Gagal memvoid data" }, { status: 500 })
  }
}
