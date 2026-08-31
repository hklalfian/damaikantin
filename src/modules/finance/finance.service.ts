import { prisma } from "@/lib/db"
import { Prisma } from "@prisma/client"

export interface PaginationParams {
  page: number
  pageSize: number
}

export interface FinanceFilterParams {
  startDate?: Date
  endDate?: Date
  businessUnitId?: string
  category?: string
  paymentMethod?: string
  search?: string
  status?: string
}

// ==================== INCOME ====================

export async function getIncomeRecords(
  pagination: PaginationParams,
  filters: FinanceFilterParams
) {
  const { page, pageSize } = pagination
  const skip = (page - 1) * pageSize

  const where: Prisma.IncomeWhereInput = {
    status: (filters.status as "ACTIVE" | "VOIDED") || "ACTIVE",
  }

  if (filters.startDate || filters.endDate) {
    where.transactionDate = {}
    if (filters.startDate) where.transactionDate.gte = filters.startDate
    if (filters.endDate) where.transactionDate.lte = filters.endDate
  }

  if (filters.businessUnitId) {
    where.businessUnitId = filters.businessUnitId
  }

  if (filters.category) {
    where.category = filters.category
  }

  if (filters.paymentMethod) {
    where.paymentMethod = filters.paymentMethod as "CASH" | "TRANSFER" | "QRIS" | "OTHER"
  }

  if (filters.search) {
    where.OR = [
      { description: { contains: filters.search, mode: "insensitive" } },
      { reference: { contains: filters.search, mode: "insensitive" } },
      { category: { contains: filters.search, mode: "insensitive" } },
    ]
  }

  const [items, total] = await Promise.all([
    prisma.income.findMany({
      where,
      include: { businessUnit: true, createdBy: { select: { name: true } } },
      orderBy: { transactionDate: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.income.count({ where }),
  ])

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  }
}

export async function getIncomeSummary(
  startDate: Date,
  endDate: Date,
  businessUnitId?: string
) {
  const where: Prisma.IncomeWhereInput = {
    status: "ACTIVE",
    transactionDate: { gte: startDate, lte: endDate },
  }

  if (businessUnitId) {
    where.businessUnitId = businessUnitId
  }

  const result = await prisma.income.aggregate({
    _sum: { amount: true },
    _count: true,
    where,
  })

  return {
    totalAmount: Number(result._sum.amount || 0),
    count: result._count,
  }
}

// ==================== EXPENSE ====================

export async function getExpenseRecords(
  pagination: PaginationParams,
  filters: FinanceFilterParams
) {
  const { page, pageSize } = pagination
  const skip = (page - 1) * pageSize

  const where: Prisma.ExpenseWhereInput = {
    status: (filters.status as "ACTIVE" | "VOIDED") || "ACTIVE",
  }

  if (filters.startDate || filters.endDate) {
    where.transactionDate = {}
    if (filters.startDate) where.transactionDate.gte = filters.startDate
    if (filters.endDate) where.transactionDate.lte = filters.endDate
  }

  if (filters.businessUnitId) {
    where.businessUnitId = filters.businessUnitId
  }

  if (filters.category) {
    where.category = filters.category
  }

  if (filters.paymentMethod) {
    where.paymentMethod = filters.paymentMethod as "CASH" | "TRANSFER" | "QRIS" | "OTHER"
  }

  if (filters.search) {
    where.OR = [
      { description: { contains: filters.search, mode: "insensitive" } },
      { vendor: { contains: filters.search, mode: "insensitive" } },
      { reference: { contains: filters.search, mode: "insensitive" } },
      { category: { contains: filters.search, mode: "insensitive" } },
    ]
  }

  const [items, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      include: { businessUnit: true, createdBy: { select: { name: true } } },
      orderBy: { transactionDate: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.expense.count({ where }),
  ])

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  }
}

export async function getExpenseSummary(
  startDate: Date,
  endDate: Date,
  businessUnitId?: string
) {
  const where: Prisma.ExpenseWhereInput = {
    status: "ACTIVE",
    transactionDate: { gte: startDate, lte: endDate },
  }

  if (businessUnitId) {
    where.businessUnitId = businessUnitId
  }

  const result = await prisma.expense.aggregate({
    _sum: { amount: true },
    _count: true,
    where,
  })

  return {
    totalAmount: Number(result._sum.amount || 0),
    count: result._count,
  }
}

// ==================== CASH FLOW ====================

export async function getCashFlow(
  date: Date,
  businessUnitId?: string
) {
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59)

  const whereIncome: Prisma.IncomeWhereInput = {
    status: "ACTIVE",
    transactionDate: { gte: startOfDay, lte: endOfDay },
  }
  const whereExpense: Prisma.ExpenseWhereInput = {
    status: "ACTIVE",
    transactionDate: { gte: startOfDay, lte: endOfDay },
  }

  if (businessUnitId) {
    whereIncome.businessUnitId = businessUnitId
    whereExpense.businessUnitId = businessUnitId
  }

  const [incomeResult, expenseResult] = await Promise.all([
    prisma.income.aggregate({
      _sum: { amount: true },
      _count: true,
      where: whereIncome,
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      _count: true,
      where: whereExpense,
    }),
  ])

  const totalIncome = Number(incomeResult._sum.amount || 0)
  const totalExpense = Number(expenseResult._sum.amount || 0)

  return {
    date: startOfDay,
    totalIncome,
    totalExpense,
    netCashFlow: totalIncome - totalExpense,
    incomeCount: incomeResult._count,
    expenseCount: expenseResult._count,
  }
}

// ==================== RECAP ====================

export async function getDailyRecap(date: Date, businessUnitId?: string) {
  return getCashFlow(date, businessUnitId)
}

export async function getWeeklyRecap(startDate: Date, businessUnitId?: string) {
  const endDate = new Date(startDate)
  endDate.setDate(endDate.getDate() + 6)

  const whereIncome: Prisma.IncomeWhereInput = {
    status: "ACTIVE",
    transactionDate: { gte: startDate, lte: endDate },
  }
  const whereExpense: Prisma.ExpenseWhereInput = {
    status: "ACTIVE",
    transactionDate: { gte: startDate, lte: endDate },
  }

  if (businessUnitId) {
    whereIncome.businessUnitId = businessUnitId
    whereExpense.businessUnitId = businessUnitId
  }

  const [incomeResult, expenseResult, incomeByUnit, expenseByUnit] = await Promise.all([
    prisma.income.aggregate({
      _sum: { amount: true },
      _count: true,
      where: whereIncome,
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      _count: true,
      where: whereExpense,
    }),
    prisma.income.groupBy({
      by: ["businessUnitId"],
      _sum: { amount: true },
      where: whereIncome,
    }),
    prisma.expense.groupBy({
      by: ["businessUnitId"],
      _sum: { amount: true },
      where: whereExpense,
    }),
  ])

  const totalIncome = Number(incomeResult._sum.amount || 0)
  const totalExpense = Number(expenseResult._sum.amount || 0)

  // Get business unit names
  const unitIds = [
    ...incomeByUnit.map((i) => i.businessUnitId),
    ...expenseByUnit.map((e) => e.businessUnitId),
  ]
  const units = await prisma.businessUnit.findMany({
    where: { id: { in: [...new Set(unitIds)] } },
  })
  const unitMap = new Map(units.map((u) => [u.id, u.name]))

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

  return {
    startDate,
    endDate,
    totalIncome,
    totalExpense,
    netCashFlow: totalIncome - totalExpense,
    incomeCount: incomeResult._count,
    expenseCount: expenseResult._count,
    breakdownByUnit,
  }
}

export async function getMonthlyRecap(year: number, month: number, businessUnitId?: string) {
  const startDate = new Date(year, month - 1, 1)
  const endDate = new Date(year, month, 0, 23, 59, 59)

  const whereIncome: Prisma.IncomeWhereInput = {
    status: "ACTIVE",
    transactionDate: { gte: startDate, lte: endDate },
  }
  const whereExpense: Prisma.ExpenseWhereInput = {
    status: "ACTIVE",
    transactionDate: { gte: startDate, lte: endDate },
  }

  if (businessUnitId) {
    whereIncome.businessUnitId = businessUnitId
    whereExpense.businessUnitId = businessUnitId
  }

  const [incomeResult, expenseResult, incomeByUnit, expenseByUnit, incomeByCategory, expenseByCategory, incomeByPayment, expenseByPayment] = await Promise.all([
    prisma.income.aggregate({ _sum: { amount: true }, _count: true, where: whereIncome }),
    prisma.expense.aggregate({ _sum: { amount: true }, _count: true, where: whereExpense }),
    prisma.income.groupBy({ by: ["businessUnitId"], _sum: { amount: true }, where: whereIncome }),
    prisma.expense.groupBy({ by: ["businessUnitId"], _sum: { amount: true }, where: whereExpense }),
    prisma.income.groupBy({ by: ["category"], _sum: { amount: true }, where: whereIncome }),
    prisma.expense.groupBy({ by: ["category"], _sum: { amount: true }, where: whereExpense }),
    prisma.income.groupBy({ by: ["paymentMethod"], _sum: { amount: true }, where: whereIncome }),
    prisma.expense.groupBy({ by: ["paymentMethod"], _sum: { amount: true }, where: whereExpense }),
  ])

  const totalIncome = Number(incomeResult._sum.amount || 0)
  const totalExpense = Number(expenseResult._sum.amount || 0)

  const unitIds = [...incomeByUnit.map((i) => i.businessUnitId), ...expenseByUnit.map((e) => e.businessUnitId)]
  const units = await prisma.businessUnit.findMany({ where: { id: { in: [...new Set(unitIds)] } } })

  return {
    startDate,
    endDate,
    totalIncome,
    totalExpense,
    netCashFlow: totalIncome - totalExpense,
    incomeCount: incomeResult._count,
    expenseCount: expenseResult._count,
    breakdownByUnit: units.map((unit) => {
      const inc = incomeByUnit.find((i) => i.businessUnitId === unit.id)
      const exp = expenseByUnit.find((e) => e.businessUnitId === unit.id)
      return {
        businessUnitName: unit.name,
        income: Number(inc?._sum.amount || 0),
        expense: Number(exp?._sum.amount || 0),
        net: Number(inc?._sum.amount || 0) - Number(exp?._sum.amount || 0),
      }
    }),
    breakdownByCategory: [
      ...incomeByCategory.map((c) => ({ category: c.category, type: "income" as const, amount: Number(c._sum.amount || 0) })),
      ...expenseByCategory.map((c) => ({ category: c.category, type: "expense" as const, amount: Number(c._sum.amount || 0) })),
    ],
    breakdownByPayment: [
      ...incomeByPayment.map((p) => ({ paymentMethod: p.paymentMethod, type: "income" as const, amount: Number(p._sum.amount || 0) })),
      ...expenseByPayment.map((p) => ({ paymentMethod: p.paymentMethod, type: "expense" as const, amount: Number(p._sum.amount || 0) })),
    ],
  }
}
