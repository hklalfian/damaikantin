import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { logAudit } from "@/lib/audit"
import { invalidateFinanceCaches } from "@/lib/mutations"

// POST /api/finance/income/[id]/void
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "finance.income.void")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params

    const income = await prisma.income.findUnique({ where: { id } })
    if (!income) {
      return NextResponse.json({ error: "Data pemasukan tidak ditemukan" }, { status: 404 })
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
      userId: (session.user as { id: string }).id,
      action: "VOID",
      module: "finance",
      recordType: "Income",
      recordId: income.id,
      oldValue: { status: income.status, amount: income.amount },
      newValue: { status: "VOIDED" },
      ipAddress: request.headers.get("x-forwarded-for"),
      userAgent: request.headers.get("user-agent"),
    })

    // Keep cached KPIs fresh
    invalidateFinanceCaches()

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error("Void income error:", error)
    return NextResponse.json({ error: "Gagal memvoid data" }, { status: 500 })
  }
}
