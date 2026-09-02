import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getApiUser, getBusinessUnitScopeFilter } from "@/lib/api-auth"

export async function GET(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const params = request.nextUrl.searchParams
  const dateStr = params.get("date")
  const businessUnitId = params.get("businessUnitId")

  if (!dateStr) {
    return NextResponse.json({ error: "Date parameter required" }, { status: 400 })
  }

  const date = new Date(dateStr)
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59)

  const where: Record<string, unknown> = {
    status: "ACTIVE",
    transactionDate: { gte: startOfDay, lte: endOfDay },
  }

  // Scope filtering
  const scopeFilter = getBusinessUnitScopeFilter(user)
  if (scopeFilter) {
    where.businessUnitId = scopeFilter.businessUnitId
  } else if (businessUnitId) {
    where.businessUnitId = businessUnitId
  }

  try {
    const [incomeRecords, expenseRecords] = await Promise.all([
      prisma.income.findMany({
        where,
        include: { businessUnit: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.expense.findMany({
        where,
        include: { businessUnit: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
    ])

    // Combine and sort by createdAt
    const transactions = [
      ...incomeRecords.map((inc) => ({
        id: inc.id,
        type: "INCOME" as const,
        amount: Number(inc.amount),
        category: inc.category,
        description: inc.description,
        paymentMethod: inc.paymentMethod,
        businessUnitName: inc.businessUnit.name,
        createdAt: inc.createdAt.toISOString(),
      })),
      ...expenseRecords.map((exp) => ({
        id: exp.id,
        type: "EXPENSE" as const,
        amount: Number(exp.amount),
        category: exp.category,
        description: exp.description,
        paymentMethod: exp.paymentMethod,
        businessUnitName: exp.businessUnit.name,
        createdAt: exp.createdAt.toISOString(),
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return NextResponse.json({ success: true, data: transactions })
  } catch (error) {
    console.error("Error fetching transactions:", error)
    return NextResponse.json({ error: "Gagal mengambil data transaksi" }, { status: 500 })
  }
}
