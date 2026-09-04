import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency, formatDate } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { getBusinessUnits } from "@/lib/queries"
import { formatWibDate, parseWibDate, addUtcDays, toWibDate } from "@/lib/wib"
import { TrendingUp, TrendingDown, Wallet } from "lucide-react"
import CashflowContent from "./cashflow-content"

export default async function CashflowPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "finance.cashflow.view")) {
    redirect("/dashboard")
  }

  const params = await searchParams
  const dateStr = typeof params.date === "string" ? params.date : ""
  const businessUnitId = typeof params.businessUnitId === "string" ? params.businessUnitId : ""
  // transactionDate is a DATE column holding the WIB calendar date. Ranges must
  // use the UTC-midnight encoding (see lib/wib.ts); local-time constructors
  // would spill one extra (previous) day into the filter.
  const startOfDay = dateStr ? parseWibDate(dateStr) : toWibDate(new Date())
  const endOfDay = addUtcDays(startOfDay, 1) // exclusive upper bound

  const [incomeResult, expenseResult, businessUnits] = await Promise.all([
    prisma.income.aggregate({
      _sum: { amount: true },
      _count: true,
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lt: endOfDay },
      },
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      _count: true,
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lt: endOfDay },
      },
    }),
    getBusinessUnits(),
  ])

  const totalIncome = Number(incomeResult._sum.amount || 0)
  const totalExpense = Number(expenseResult._sum.amount || 0)
  const netCashFlow = totalIncome - totalExpense

  // Get per-unit breakdown
  const [incomeByUnit, expenseByUnit] = await Promise.all([
    prisma.income.groupBy({
      by: ["businessUnitId"],
      _sum: { amount: true },
      _count: true,
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lt: endOfDay },
      },
    }),
    prisma.expense.groupBy({
      by: ["businessUnitId"],
      _sum: { amount: true },
      _count: true,
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lt: endOfDay },
      },
    }),
  ])

  const unitBreakdown = businessUnits.map((unit) => {
    const inc = incomeByUnit.find((i) => i.businessUnitId === unit.id)
    const exp = expenseByUnit.find((e) => e.businessUnitId === unit.id)
    return {
      name: unit.name,
      income: Number(inc?._sum.amount || 0),
      expense: Number(exp?._sum.amount || 0),
      net: Number(inc?._sum.amount || 0) - Number(exp?._sum.amount || 0),
    }
  })

  // Fetch initial transactions for the client component
  const [incomeRecords, expenseRecords] = await Promise.all([
    prisma.income.findMany({
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lt: endOfDay },
      },
      include: { businessUnit: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.expense.findMany({
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lt: endOfDay },
      },
      include: { businessUnit: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const initialTransactions = [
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Kas</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Arus kas harian</p>
      </div>

      {/* Date selector */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <form className="flex items-center gap-4">
          <label className="text-sm font-medium text-[var(--foreground)]">Tanggal:</label>
          <input
            type="date"
            name="date"
            defaultValue={dateStr || formatWibDate(new Date())}
            className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-[var(--muted)] text-[var(--foreground)] rounded-md text-sm font-medium hover:bg-[var(--muted)] transition-colors"
          >
            Lihat
          </button>
        </form>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Total Pemasukan</span>
            <div className="bg-emerald-50 text-emerald-600 p-2 rounded-md">
              <TrendingUp size={20} />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600">
            {formatCurrency(totalIncome)}
          </p>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">{incomeResult._count} transaksi</p>
        </div>

        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Total Pengeluaran</span>
            <div className="bg-red-50 text-red-600 p-2 rounded-md">
              <TrendingDown size={20} />
            </div>
          </div>
          <p className="text-2xl font-bold text-red-600">
            {formatCurrency(totalExpense)}
          </p>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">{expenseResult._count} transaksi</p>
        </div>

        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Net Cash Flow</span>
            <div className={`${netCashFlow >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"} p-2 rounded-md`}>
              <Wallet size={20} />
            </div>
          </div>
          <p className={`text-2xl font-bold ${netCashFlow >= 0 ? "text-emerald-600" : "text-red-600"}`}>
            {formatCurrency(netCashFlow)}
          </p>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {formatDate(startOfDay)}
          </p>
        </div>
      </div>

      {/* Quick Input + Transaction List */}
      <CashflowContent
        selectedDate={dateStr || formatWibDate(new Date())}
        initialTransactions={initialTransactions}
        businessUnits={businessUnits.map((u) => ({ id: u.id, name: u.name, code: u.code }))}
        businessUnitId={businessUnitId}
      />

      {/* Breakdown by Business Unit */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <h3 className="text-lg font-semibold text-[var(--foreground)] mb-4">
          Breakdown per Business Unit
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--muted)] border-b border-[var(--border)]">
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Business Unit</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Pemasukan</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Pengeluaran</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {unitBreakdown.map((unit) => (
                <tr key={unit.name} className="hover:bg-[var(--muted)]">
                  <td className="px-4 py-3 font-medium text-[var(--foreground)]">{unit.name}</td>
                  <td className="px-4 py-3 text-right text-emerald-600">
                    {formatCurrency(unit.income)}
                  </td>
                  <td className="px-4 py-3 text-right text-red-600">
                    {formatCurrency(unit.expense)}
                  </td>
                  <td className={`px-4 py-3 text-right font-medium ${unit.net >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {formatCurrency(unit.net)}
                  </td>
                </tr>
              ))}
              <tr className="bg-[var(--muted)] font-semibold">
                <td className="px-4 py-3 text-[var(--foreground)]">Total</td>
                <td className="px-4 py-3 text-right text-emerald-600">{formatCurrency(totalIncome)}</td>
                <td className="px-4 py-3 text-right text-red-600">{formatCurrency(totalExpense)}</td>
                <td className={`px-4 py-3 text-right ${netCashFlow >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {formatCurrency(netCashFlow)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
