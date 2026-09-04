import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { logAudit } from "@/lib/audit"
import { invalidateFinanceCaches } from "@/lib/mutations"
import { getApiUser, isBusinessUnitInScope, getClientIp, getUserAgent } from "@/lib/api-auth"

// POST /api/finance/expense/[id]/void
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "finance.expense.void")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params

    const expense = await prisma.expense.findUnique({ where: { id } })
    if (!expense) {
      return NextResponse.json({ error: "Data pengeluaran tidak ditemukan" }, { status: 404 })
    }

    if (!isBusinessUnitInScope(user, expense.businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke data ini" }, { status: 403 })
    }

    if (expense.status === "VOIDED") {
      return NextResponse.json({ error: "Data sudah di-void" }, { status: 400 })
    }

    const updated = await prisma.expense.update({
      where: { id },
      data: { status: "VOIDED" },
    })

    // Audit log — non-blocking, written after the response is sent
    logAudit({
      userId: user.id,
      action: "VOID",
      module: "finance",
      recordType: "Expense",
      recordId: expense.id,
      oldValue: { status: expense.status, amount: expense.amount },
      newValue: { status: "VOIDED" },
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
    })

    // Keep cached KPIs fresh
    invalidateFinanceCaches()

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error("Void expense error:", error)
    return NextResponse.json({ error: "Gagal memvoid data" }, { status: 500 })
  }
}
