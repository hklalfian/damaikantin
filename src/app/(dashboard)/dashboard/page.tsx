import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency } from "@/lib/utils"
import { hasPermission, getScopeLevel } from "@/lib/permissions"
import { getDashboardStats, getCachedMonthlyChart } from "@/lib/queries"
import { getSession } from "@/lib/auth-helpers"
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  Package,
  Activity,
} from "lucide-react"
import DashboardCharts from "@/components/dashboard/dashboard-charts"
import { toWibDate } from "@/lib/wib"

const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]

const categoryMap: Record<string, { label: string; icon: string; color: string }> = {
  COFFEE_SHOP: { label: "Coffee & Dapur", icon: "☕", color: "#013434" },
  MARKET: { label: "Market", icon: "🏪", color: "#059669" },
  WAHANA: { label: "Wahana", icon: "🎢", color: "#7c3aed" },
}

// JSX is only constructed here, at module scope — never inside a try/catch.
const KPI_ICONS = {
  trendUp: <TrendingUp size={20} />,
  trendDown: <TrendingDown size={20} />,
  wallet: <Wallet size={20} />,
  users: <Users size={20} />,
  package: <Package size={20} />,
  activity: <Activity size={20} />,
}

interface DashboardView {
  welcomeMessage: string
  kpis: { title: string; value: string; icon: React.ReactNode; color: string; bg: string }[]
  summaries: { title: string; value: string; icon: React.ReactNode; color: string; bg: string }[]
  chartData: { month: string; revenue: number; expense: number }[]
  chartTitle: string
  chartSubtitle: string
  revenueStreams: { category: string; label: string; revenue: number; percentage: number; icon: string; color: string }[]
}

async function buildDashboardView(input: {
  role: string
  roleGroup: string
  name: string
  scopedUnitIds: string[] | null
}): Promise<DashboardView> {
  const { role, roleGroup, name, scopedUnitIds } = input
  // KPI/chart boundaries follow the WIB calendar (DATE columns store WIB dates),
  // so derive "today"/"this month" from the UTC-midnight encoding — lib/wib.ts.
  const startOfDay = toWibDate(new Date())
  const currentYear = startOfDay.getUTCFullYear()
  const currentMonthIndex = startOfDay.getUTCMonth()
  const startOfMonth = new Date(Date.UTC(currentYear, currentMonthIndex, 1))
  const currentMonthName = monthNames[currentMonthIndex]
  const daysInMonth = new Date(Date.UTC(currentYear, currentMonthIndex + 1, 0)).getUTCDate()
  const currentDay = startOfDay.getUTCDate()

  let stats: {
    dailyIncome: number
    dailyExpense: number
    monthlyIncome: number
    monthlyExpense: number
    totalEmployees: number
    activeAssets: number
    pendingLoans: number
    businessUnits: { id: string; name: string; code: string; status: string }[]
  }

  if (scopedUnitIds && scopedUnitIds.length > 0) {
    const unitWhere = { businessUnitId: { in: scopedUnitIds } }
    const [dailyIncome, dailyExpense, monthlyIncome, monthlyExpense, totalEmployees, activeAssets, pendingLoans, businessUnits] =
      await Promise.all([
        prisma.income.aggregate({
          _sum: { amount: true },
          where: { transactionDate: { gte: startOfDay }, status: "ACTIVE", ...unitWhere },
        }),
        prisma.expense.aggregate({
          _sum: { amount: true },
          where: { transactionDate: { gte: startOfDay }, status: "ACTIVE", ...unitWhere },
        }),
        prisma.income.aggregate({
          _sum: { amount: true },
          where: { transactionDate: { gte: startOfMonth }, status: "ACTIVE", ...unitWhere },
        }),
        prisma.expense.aggregate({
          _sum: { amount: true },
          where: { transactionDate: { gte: startOfMonth }, status: "ACTIVE", ...unitWhere },
        }),
        prisma.employee.count({ where: { employmentStatus: "ACTIVE", ...unitWhere } }),
        prisma.asset.count({ where: { status: "ACTIVE", ...unitWhere } }),
        prisma.employeeLoan.count({
          where: {
            status: { in: ["ACTIVE", "PARTIALLY_PAID", "APPROVED"] },
            employee: { businessUnitId: { in: scopedUnitIds } },
          },
        }),
        prisma.businessUnit.findMany({
          where: { id: { in: scopedUnitIds } },
          select: { id: true, name: true, code: true, status: true },
        }),
      ])
    stats = {
      dailyIncome: Number(dailyIncome._sum.amount || 0),
      dailyExpense: Number(dailyExpense._sum.amount || 0),
      monthlyIncome: Number(monthlyIncome._sum.amount || 0),
      monthlyExpense: Number(monthlyExpense._sum.amount || 0),
      totalEmployees,
      activeAssets,
      pendingLoans,
      businessUnits,
    }
  } else {
    stats = await getDashboardStats()
  }

  // Chart data (income per business unit + day-by-day series) is cached for
  // the current month — only today's slice of the day series is volatile, and
  // finance mutations revalidate the "dashboard-stats" tag.
  const monthlyChart = await getCachedMonthlyChart(currentYear, currentMonthIndex, scopedUnitIds)
  const monthlyIncomeByBusinessUnit = monthlyChart.byBusinessUnit
  const dailyData = monthlyChart.daySeries

  const dailyIncomeTotal = stats.dailyIncome
  const dailyExpenseTotal = stats.dailyExpense
  const monthlyIncomeTotal = stats.monthlyIncome
  const monthlyExpenseTotal = stats.monthlyExpense
  const dailyNet = dailyIncomeTotal - dailyExpenseTotal
  const monthlyNet = monthlyIncomeTotal - monthlyExpenseTotal

  // Map business units into dashboard category groups
  const unitToCategory: Record<string, string> = {}
  for (const bu of stats.businessUnits) {
    const code = bu.code.toUpperCase()
    if (code.includes("CAFE") || code.includes("DAPUR") || code.includes("KOP")) {
      unitToCategory[bu.id] = "COFFEE_SHOP"
    } else if (code.includes("MARKET") || code.includes("PASAR")) {
      unitToCategory[bu.id] = "MARKET"
    } else {
      unitToCategory[bu.id] = "WAHANA"
    }
  }

  const categoryRevenue: Record<string, number> = { COFFEE_SHOP: 0, MARKET: 0, WAHANA: 0 }
  for (const item of monthlyIncomeByBusinessUnit) {
    const cat = unitToCategory[item.businessUnitId] || "WAHANA"
    categoryRevenue[cat] += item.total
  }
  const totalRevenue = Object.values(categoryRevenue).reduce((a, b) => a + b, 0)

  const revenueStreams = Object.entries(categoryRevenue).map(([key, revenue]) => ({
    category: key,
    label: categoryMap[key]?.label || key,
    revenue,
    percentage: totalRevenue > 0 ? Math.round((revenue / totalRevenue) * 100) : 0,
    icon: categoryMap[key]?.icon || "📊",
    color: categoryMap[key]?.color || "#64748b",
  }))

  // Fill in missing days with 0 values
  const chartData = Array.from({ length: currentDay }, (_, i) => {
    const day = i + 1
    const found = dailyData.find((d) => d.day === day)
    return {
      month: day.toString(),
      revenue: found ? Number(found.revenue) || 0 : 0,
      expense: found ? Number(found.expense) || 0 : 0,
    }
  })

  const chartTitle = `Revenue Growth - ${currentMonthName} ${currentYear}`
  const chartSubtitle = `${currentDay} dari ${daysInMonth} hari`

  const kpis = [
    {
      title: "Pemasukan Hari Ini",
      value: formatCurrency(dailyIncomeTotal),
      icon: KPI_ICONS.trendUp,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      title: "Pengeluaran Hari Ini",
      value: formatCurrency(dailyExpenseTotal),
      icon: KPI_ICONS.trendDown,
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      title: "Net Cash Flow Hari Ini",
      value: formatCurrency(dailyNet),
      icon: KPI_ICONS.wallet,
      color: dailyNet >= 0 ? "text-emerald-600" : "text-red-600",
      bg: dailyNet >= 0 ? "bg-emerald-50" : "bg-red-50",
    },
  ]

  const summaries = [
    {
      title: "Pemasukan Bulan Ini",
      value: formatCurrency(monthlyIncomeTotal),
      icon: KPI_ICONS.trendUp,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      title: "Pengeluaran Bulan Ini",
      value: formatCurrency(monthlyExpenseTotal),
      icon: KPI_ICONS.trendDown,
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      title: "Net Cash Flow Bulan Ini",
      value: formatCurrency(monthlyNet),
      icon: KPI_ICONS.wallet,
      color: monthlyNet >= 0 ? "text-emerald-600" : "text-red-600",
      bg: monthlyNet >= 0 ? "bg-emerald-50" : "bg-red-50",
    },
    {
      title: "Karyawan Aktif",
      value: stats.totalEmployees.toString(),
      icon: KPI_ICONS.users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Asset Aktif",
      value: stats.activeAssets.toString(),
      icon: KPI_ICONS.package,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      title: "Pinjaman Berjalan",
      value: stats.pendingLoans.toString(),
      icon: KPI_ICONS.activity,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ]

  const welcomeMessages: Record<string, string> = {
    OWNER: "Welcome back Mr. Muzakkir! whats next in your mind??",
    FINANCE: "Welcome back Mr. Joel! this is your dashboard! thankyou for everything.",
    DEVELOPER: ">_< why you come back here Mr. Haikal?",
    DEV: ">_< why you come back here Mr. Haikal?",
  }
  const roleGroupWelcome = roleGroup === "OWNER" || role === "OWNER" ? "OWNER" : roleGroup
  const welcomeMessage = welcomeMessages[role] || welcomeMessages[roleGroupWelcome] || `Welcome back, ${name}!`

  return {
    welcomeMessage,
    kpis,
    summaries,
    chartData,
    chartTitle,
    chartSubtitle,
    revenueStreams,
  }
}

export default async function DashboardPage() {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const { role, roleGroup, businessUnitIds, name } = session.user

  // Crew doesn't have dashboard.view — redirect to their workspace
  if (!hasPermission(role, "dashboard.view")) {
    redirect("/workspace/crew")
  }

  const scopeLevel = getScopeLevel(role)
  const scopedUnitIds =
    scopeLevel !== "global" && businessUnitIds.length > 0 ? businessUnitIds : null

  let view: DashboardView | null = null
  try {
    view = await buildDashboardView({ role, roleGroup, name, scopedUnitIds })
  } catch (error) {
    console.error("[Dashboard] Error:", error)
  }

  if (!view) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Welcome back, {name}</h1>
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-12 text-center">
          <p className="text-[var(--muted-foreground)]">Memuat data dashboard...</p>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">Menghubungkan ke database</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">{view.welcomeMessage}</h1>
      </div>

      {/* KPI Cards - Row 1 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {view.kpis.map((kpi) => (
          <div key={kpi.title} className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-[var(--muted-foreground)]">{kpi.title}</span>
              <div className={`${kpi.bg} ${kpi.color} p-2 rounded-md`}>{kpi.icon}</div>
            </div>
            <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Revenue Chart + Revenue Streams (chart di-load async agar halaman tetap ringan) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DashboardCharts chartData={view.chartData} chartTitle={view.chartTitle} chartSubtitle={view.chartSubtitle} streams={view.revenueStreams} />
      </div>

      {/* Summary Cards - Row 2 */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {view.summaries.map((summary) => (
          <div key={summary.title} className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[var(--muted-foreground)]">{summary.title}</span>
              <div className={`${summary.bg} ${summary.color} p-1.5 rounded-md`}>{summary.icon}</div>
            </div>
            <p className={`text-lg font-bold ${summary.color}`}>{summary.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
