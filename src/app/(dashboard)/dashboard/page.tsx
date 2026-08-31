import { getSession } from "@/lib/auth-helpers"
import { redirect } from "next/navigation"
import { createPrismaClient } from "@/lib/db"
import { formatCurrency } from "@/lib/utils"
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  Package,
  Activity,
} from "lucide-react"

export default async function DashboardPage() {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const prisma = createPrismaClient()

  try {
    // Fetch dashboard data
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const [
      dailyIncome,
      dailyExpense,
      monthlyIncome,
      monthlyExpense,
      totalEmployees,
      activeAssets,
      pendingLoans,
    ] = await Promise.all([
      prisma.income.aggregate({
        _sum: { amount: true },
        where: {
          transactionDate: { gte: startOfDay },
          status: "ACTIVE",
        },
      }),
      prisma.expense.aggregate({
        _sum: { amount: true },
        where: {
          transactionDate: { gte: startOfDay },
          status: "ACTIVE",
        },
      }),
      prisma.income.aggregate({
        _sum: { amount: true },
        where: {
          transactionDate: { gte: startOfMonth },
          status: "ACTIVE",
        },
      }),
      prisma.expense.aggregate({
        _sum: { amount: true },
        where: {
          transactionDate: { gte: startOfMonth },
          status: "ACTIVE",
        },
      }),
      prisma.employee.count({ where: { employmentStatus: "ACTIVE" } }),
      prisma.asset.count({ where: { status: "ACTIVE" } }),
      prisma.employeeLoan.count({ where: { status: { in: ["ACTIVE", "PARTIALLY_PAID", "APPROVED"] } } }),
    ])

    await prisma.$disconnect()

    const dailyIncomeTotal = Number(dailyIncome._sum.amount || 0)
    const dailyExpenseTotal = Number(dailyExpense._sum.amount || 0)
    const dailyNet = dailyIncomeTotal - dailyExpenseTotal
    const monthlyIncomeTotal = Number(monthlyIncome._sum.amount || 0)
    const monthlyExpenseTotal = Number(monthlyExpense._sum.amount || 0)
    const monthlyNet = monthlyIncomeTotal - monthlyExpenseTotal

    const kpis = [
      {
        title: "Pemasukan Hari Ini",
        value: formatCurrency(dailyIncomeTotal),
        icon: <TrendingUp size={20} />,
        color: "text-emerald-600",
        bg: "bg-emerald-50",
      },
      {
        title: "Pengeluaran Hari Ini",
        value: formatCurrency(dailyExpenseTotal),
        icon: <TrendingDown size={20} />,
        color: "text-red-600",
        bg: "bg-red-50",
      },
      {
        title: "Net Cash Flow Hari Ini",
        value: formatCurrency(dailyNet),
        icon: <Wallet size={20} />,
        color: dailyNet >= 0 ? "text-emerald-600" : "text-red-600",
        bg: dailyNet >= 0 ? "bg-emerald-50" : "bg-red-50",
      },
      {
        title: "Pemasukan Bulan Ini",
        value: formatCurrency(monthlyIncomeTotal),
        icon: <TrendingUp size={20} />,
        color: "text-emerald-600",
        bg: "bg-emerald-50",
      },
      {
        title: "Pengeluaran Bulan Ini",
        value: formatCurrency(monthlyExpenseTotal),
        icon: <TrendingDown size={20} />,
        color: "text-red-600",
        bg: "bg-red-50",
      },
      {
        title: "Net Cash Flow Bulan Ini",
        value: formatCurrency(monthlyNet),
        icon: <Wallet size={20} />,
        color: monthlyNet >= 0 ? "text-emerald-600" : "text-red-600",
        bg: monthlyNet >= 0 ? "bg-emerald-50" : "bg-red-50",
      },
    ]

    const summaries = [
      {
        title: "Karyawan Aktif",
        value: totalEmployees,
        icon: <Users size={20} />,
        color: "text-blue-600",
        bg: "bg-blue-50",
      },
      {
        title: "Asset Aktif",
        value: activeAssets,
        icon: <Package size={20} />,
        color: "text-purple-600",
        bg: "bg-purple-50",
      },
      {
        title: "Pinjaman Berjalan",
        value: pendingLoans,
        icon: <Activity size={20} />,
        color: "text-amber-600",
        bg: "bg-amber-50",
      },
    ]

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Ringkasan operasional DAMAI KANTIN
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.title}
              className="bg-white rounded-lg border border-slate-200 p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-slate-500">{kpi.title}</span>
                <div className={`${kpi.bg} ${kpi.color} p-2 rounded-md`}>
                  {kpi.icon}
                </div>
              </div>
              <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
            </div>
          ))}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {summaries.map((summary) => (
            <div
              key={summary.title}
              className="bg-white rounded-lg border border-slate-200 p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-slate-500">{summary.title}</span>
                <div className={`${summary.bg} ${summary.color} p-2 rounded-md`}>
                  {summary.icon}
                </div>
              </div>
              <p className={`text-2xl font-bold ${summary.color}`}>
                {summary.value}
              </p>
            </div>
          ))}
        </div>

        {/* Business Units */}
        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Business Units
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {["Cafe & Dapur", "Market", "Flying Fox", "ATV & Scooter", "Kolam Renang"].map(
              (unit) => (
                <div
                  key={unit}
                  className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-center"
                >
                  <p className="text-sm font-medium text-slate-700">{unit}</p>
                  <p className="text-xs text-slate-500 mt-1">View Details →</p>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    )
  } catch (error) {
    console.error("[Dashboard] Error:", error)
    await prisma.$disconnect().catch(() => {})

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Ringkasan operasional DAMAI KANTIN</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
          <p className="text-slate-500">Memuat data dashboard...</p>
          <p className="text-xs text-slate-400 mt-2">Menghubungkan ke database</p>
        </div>
      </div>
    )
  }
}
