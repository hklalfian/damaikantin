import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { logAudit } from "@/lib/audit"
import { invalidateFinanceCaches } from "@/lib/mutations"
import { getApiUser, isBusinessUnitInScope, getClientIp, getUserAgent } from "@/lib/api-auth"

// POST /api/finance/income/[id]/void
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "finance.income.void")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params

    const income = await prisma.income.findUnique({ where: { id } })
    if (!income) {
      return NextResponse.json({ error: "Data pemasukan tidak ditemukan" }, { status: 404 })
    }

    if (!isBusinessUnitInScope(user, income.businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke data ini" }, { status: 403 })
    }

    if (income.status === "VOIDED") {
      return NextResponse.json({ error: "Data sudah di-void" }, { status: 400 })
    }

    const updated = await prisma.income.update({
      where: { id },
      data: { status: "VOIDED" },
    })

    // Audit log — non-blocking, written after the response is sent
    logAudit({
      userId: user.id,
      action: "VOID",
      module: "finance",
      recordType: "Income",
      recordId: income.id,
      oldValue: { status: income.status, amount: income.amount },
      newValue: { status: "VOIDED" },
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
    })

    // Keep cached KPIs fresh
    invalidateFinanceCaches()

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error("Void income error:", error)
    return NextResponse.json({ error: "Gagal memvoid data" }, { status: 500 })
  }
}
