import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// POST /api/employees/loans/[id]/approve
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "loans.approve")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params

    const loan = await prisma.employeeLoan.findUnique({ where: { id } })
    if (!loan) {
      return NextResponse.json({ error: "Pinjaman tidak ditemukan" }, { status: 404 })
    }

    if (loan.status !== "PENDING") {
      return NextResponse.json({ error: "Hanya pinjaman dengan status PENDING yang bisa disetujui" }, { status: 400 })
    }

    const updated = await prisma.employeeLoan.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedById: (session.user as { id: string }).id,
        approvedAt: new Date(),
      },
    })

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "APPROVE",
        module: "loans",
        recordType: "EmployeeLoan",
        recordId: loan.id,
        oldValue: { status: loan.status },
        newValue: { status: "APPROVED" },
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error("Approve loan error:", error)
    return NextResponse.json({ error: "Gagal menyetujui pinjaman" }, { status: 500 })
  }
}
