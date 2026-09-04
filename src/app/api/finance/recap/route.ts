import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser, getBusinessUnitScopeFilter, isBusinessUnitInScope } from "@/lib/api-auth"
import { formatWibDate, parseWibDate, addUtcDays } from "@/lib/wib"

export async function GET(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "finance.recap.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const period = searchParams.get("period") || "daily"
  const dateStr = searchParams.get("date") || formatWibDate(new Date())
  const businessUnitId = searchParams.get("businessUnitId") || ""

  // Apply scope filter
  const scopeFilter = getBusinessUnitScopeFilter(user)

  // transactionDate is a DATE column holding the WIB calendar date, so every
  // boundary is expressed as a UTC-midnight instant (see lib/wib.ts). Weeks run
  // Monday..Sunday in WIB; both are computed in the UTC date domain.
  const dayStart = parseWibDate(dateStr)

  let startDate: Date
  let endExclusive: Date

  switch (period) {
    case "weekly": {
      const mondayOffset = (dayStart.getUTCDay() + 6) % 7
      startDate = addUtcDays(dayStart, -mondayOffset)
      endExclusive = addUtcDays(startDate, 7)
      break
    }
    case "monthly": {
      startDate = new Date(Date.UTC(dayStart.getUTCFullYear(), dayStart.getUTCMonth(), 1))
      endExclusive = new Date(Date.UTC(dayStart.getUTCFullYear(), dayStart.getUTCMonth() + 1, 1))
      break
    }
    default: {
      startDate = dayStart
      endExclusive = addUtcDays(dayStart, 1)
    }
  }

  const incomeWhere: Record<string, unknown> = {
    status: "ACTIVE",
    transactionDate: { gte: startDate, lt: endExclusive },
    ...scopeFilter,
  }
  const expenseWhere: Record<string, unknown> = {
    status: "ACTIVE",
    transactionDate: { gte: startDate, lt: endExclusive },
    ...scopeFilter,
  }

  if (businessUnitId) {
    if (!isBusinessUnitInScope(user, businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
    }
    incomeWhere.businessUnitId = businessUnitId
    expenseWhere.businessUnitId = businessUnitId
  }

  const [incomeResult, expenseResult, incomeByUnit, expenseByUnit] = await Promise.all([
    prisma.income.aggregate({
      _sum: { amount: true },
      _count: true,
      where: incomeWhere,
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      _count: true,
      where: expenseWhere,
    }),
    prisma.income.groupBy({
      by: ["businessUnitId"],
      _sum: { amount: true },
      where: incomeWhere,
    }),
    prisma.expense.groupBy({
      by: ["businessUnitId"],
      _sum: { amount: true },
      where: expenseWhere,
    }),
  ])

  const totalIncome = Number(incomeResult._sum.amount || 0)
  const totalExpense = Number(expenseResult._sum.amount || 0)

  // Get unit names
  const unitIds = [
    ...incomeByUnit.map((i) => i.businessUnitId),
    ...expenseByUnit.map((e) => e.businessUnitId),
  ]
  const units = await prisma.businessUnit.findMany({
    where: { id: { in: [...new Set(unitIds)] } },
  })

  const breakdownByUnit = units.map((unit) => {
    const inc = incomeByUnit.find((i) => i.businessUnitId === unit.id)
    const exp = expenseByUnit.find((e) => e.businessUnitId === unit.id)
    return {
      businessUnitId: unit.id,
      businessUnitName: unit.name,
      income: Number(inc?._sum.amount || 0),
      expense: Number(exp?._sum.amount || 0),
      net: Number(inc?._sum.amount || 0) - Number(exp?._sum.amount || 0),
    }
  })

  return NextResponse.json({
    success: true,
    data: {
      period,
      startDate,
      endDate: endExclusive,
      totalIncome,
      totalExpense,
      netCashFlow: totalIncome - totalExpense,
      incomeCount: incomeResult._count,
      expenseCount: expenseResult._count,
      breakdownByUnit,
    },
  })
}
