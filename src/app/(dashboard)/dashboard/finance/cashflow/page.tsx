import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency, formatDate } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { TrendingUp, TrendingDown, Wallet } from "lucide-react"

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
  const date = dateStr ? new Date(dateStr) : new Date()
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59)

  const [incomeResult, expenseResult, businessUnits] = await Promise.all([
    prisma.income.aggregate({
      _sum: { amount: true },
      _count: true,
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      _count: true,
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.businessUnit.findMany({ orderBy: { name: "asc" } }),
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
        transactionDate: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.expense.groupBy({
      by: ["businessUnitId"],
      _sum: { amount: true },
      _count: true,
      where: {
        status: "ACTIVE",
        transactionDate: { gte: startOfDay, lte: endOfDay },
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kas</h1>
        <p className="text-sm text-slate-500 mt-1">Arus kas harian</p>
      </div>

      {/* Date selector */}
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <form className="flex items-center gap-4">
          <label className="text-sm font-medium text-slate-700">Tanggal:</label>
          <input
            type="date"
            name="date"
            defaultValue={dateStr || new Date().toISOString().split("T")[0]}
            className="px-3 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-slate-100 text-slate-700 rounded-md text-sm font-medium hover:bg-slate-200 transition-colors"
          >
            Lihat
          </button>
        </form>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">Total Pemasukan</span>
            <div className="bg-emerald-50 text-emerald-600 p-2 rounded-md">
              <TrendingUp size={20} />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600">
            {formatCurrency(totalIncome)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{incomeResult._count} transaksi</p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">Total Pengeluaran</span>
            <div className="bg-red-50 text-red-600 p-2 rounded-md">
              <TrendingDown size={20} />
            </div>
          </div>
          <p className="text-2xl font-bold text-red-600">
            {formatCurrency(totalExpense)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{expenseResult._count} transaksi</p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">Net Cash Flow</span>
            <div className={`${netCashFlow >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"} p-2 rounded-md`}>
              <Wallet size={20} />
            </div>
          </div>
          <p className={`text-2xl font-bold ${netCashFlow >= 0 ? "text-emerald-600" : "text-red-600"}`}>
            {formatCurrency(netCashFlow)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {formatDate(date)}
          </p>
        </div>
      </div>

      {/* Breakdown by Business Unit */}
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">
          Breakdown per Business Unit
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-left font-medium text-slate-600">Business Unit</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Pemasukan</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Pengeluaran</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unitBreakdown.map((unit) => (
                <tr key={unit.name} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{unit.name}</td>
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
              <tr className="bg-slate-50 font-semibold">
                <td className="px-4 py-3 text-slate-900">Total</td>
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
