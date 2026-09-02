import { getSession } from "@/lib/auth-helpers"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { getDashboardStats } from "@/lib/queries"
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  Package,
  Activity,
} from "lucide-react"
import { RevenueChart } from "@/components/dashboard/revenue-chart"
import { RevenueStreams } from "@/components/dashboard/revenue-streams"

export default async function DashboardPage() {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  // Crew doesn't have dashboard.view — redirect to their workspace
  if (!hasPermission(session.user.role, "dashboard.view")) {
    redirect("/workspace/crew")
  }

  try {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const stats = await Promise.all([
      getDashboardStats(),
      prisma.income.groupBy({
        by: ["businessUnitId"],
        _sum: { amount: true },
        where: {
          transactionDate: { gte: startOfMonth },
          status: "ACTIVE",
        },
      }),
    ])
    const dashboardStats = stats[0]
    const monthlyIncomeByBusinessUnit = stats[1]

    const {
      dailyIncomeTotal,
      dailyExpenseTotal,
      monthlyIncomeTotal,
      monthlyExpenseTotal,
    } = {
      dailyIncomeTotal: dashboardStats.dailyIncome,
      dailyExpenseTotal: dashboardStats.dailyExpense,
      monthlyIncomeTotal: dashboardStats.monthlyIncome,
      monthlyExpenseTotal: dashboardStats.monthlyExpense,
    }
    const dailyNet = dailyIncomeTotal - dailyExpenseTotal
    const monthlyNet = monthlyIncomeTotal - monthlyExpenseTotal
    const totalEmployees = dashboardStats.totalEmployees
    const activeAssets = dashboardStats.activeAssets
    const pendingLoans = dashboardStats.pendingLoans
    const businessUnits = dashboardStats.businessUnits

    // Map business unit IDs to category groups
    const categoryMap: Record<string, { label: string; icon: string; color: string }> = {
      "COFFEE_SHOP": { label: "Coffee & Dapur", icon: "☕", color: "#013434" },
      "MARKET": { label: "Market", icon: "🏪", color: "#059669" },
      "WAHANA": { label: "Wahana", icon: "🎢", color: "#7c3aed" },
    }

    // Group business units into categories
    const categoryRevenue: Record<string, number> = {
      COFFEE_SHOP: 0,
      MARKET: 0,
      WAHANA: 0,
    }

    const unitToCategory: Record<string, string> = {}
    for (const bu of businessUnits) {
      const code = bu.code.toUpperCase()
      if (code.includes("CAFE") || code.includes("DAPUR") || code.includes("KOP")) {
        unitToCategory[bu.id] = "COFFEE_SHOP"
      } else if (code.includes("MARKET") || code.includes("PASAR")) {
        unitToCategory[bu.id] = "MARKET"
      } else {
        // Flying Fox, ATV, Scooter, Kolam Renang
        unitToCategory[bu.id] = "WAHANA"
      }
    }

    for (const item of monthlyIncomeByBusinessUnit) {
      const cat = unitToCategory[item.businessUnitId] || "WAHANA"
      categoryRevenue[cat] += Number(item._sum.amount || 0)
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

    // Chart data — daily income/expense for the current month
    const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
    const currentMonthName = monthNames[now.getMonth()]
    const currentYear = now.getFullYear()
    const endOfMonth = new Date(currentYear, now.getMonth() + 1, 0, 23, 59, 59)

    const dailyData = await prisma.$queryRaw<{ day: number; revenue: unknown; expense: unknown }[]>`
      SELECT
        EXTRACT(DAY FROM "transactionDate")::int as day,
        SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) as revenue,
        SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as expense
      FROM (
        SELECT amount, "transactionDate", 'INCOME' as type FROM "Income"
        WHERE status = 'ACTIVE'
          AND "transactionDate" >= ${startOfMonth}
          AND "transactionDate" <= ${endOfMonth}
      UNION ALL
        SELECT amount, "transactionDate", 'EXPENSE' as type FROM "Expense"
        WHERE status = 'ACTIVE'
          AND "transactionDate" >= ${startOfMonth}
          AND "transactionDate" <= ${endOfMonth}
      ) combined
      GROUP BY EXTRACT(DAY FROM "transactionDate")
      ORDER BY day
    `

    // Fill in missing days with 0 values
    const daysInMonth = new Date(currentYear, now.getMonth() + 1, 0).getDate()
    const currentDay = now.getDate()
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
    ]

    const summaries = [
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
      {
        title: "Karyawan Aktif",
        value: totalEmployees.toString(),
        icon: <Users size={20} />,
        color: "text-blue-600",
        bg: "bg-blue-50",
      },
      {
        title: "Asset Aktif",
        value: activeAssets.toString(),
        icon: <Package size={20} />,
        color: "text-purple-600",
        bg: "bg-purple-50",
      },
      {
        title: "Pinjaman Berjalan",
        value: pendingLoans.toString(),
        icon: <Activity size={20} />,
        color: "text-amber-600",
        bg: "bg-amber-50",
      },
    ]

    // Personalized welcome messages based on role
    const role = session.user.role
    const welcomeMessages: Record<string, string> = {
      OWNER: "Welcome back Mr. Muzakkir! whats next in your mind??",
      FINANCE: "Welcome back Mr. Joel! this is your dashboard! thankyou for everything.",
      DEVELOPER: ">_< why you come back here Mr. Haikal?",
      DEV: ">_< why you come back here Mr. Haikal?",
    }
    const welcomeMessage = welcomeMessages[role] || `Welcome back, ${session.user.name}!`

    return (
      <div className="space-y-6">
        {/* Welcome */}
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">
            {welcomeMessage}
          </h1>
        </div>

        {/* KPI Cards - Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.title}
              className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-[var(--muted-foreground)]">{kpi.title}</span>
                <div className={`${kpi.bg} ${kpi.color} p-2 rounded-md`}>
                  {kpi.icon}
                </div>
              </div>
              <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
            </div>
          ))}
        </div>

        {/* Revenue Chart + Revenue Streams */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <RevenueChart data={chartData} title={chartTitle} subtitle={chartSubtitle} />
          <RevenueStreams streams={revenueStreams} />
        </div>

        {/* Summary Cards - Row 2 */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {summaries.map((summary) => (
            <div
              key={summary.title}
              className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[var(--muted-foreground)]">{summary.title}</span>
                <div className={`${summary.bg} ${summary.color} p-1.5 rounded-md`}>
                  {summary.icon}
                </div>
              </div>
              <p className={`text-lg font-bold ${summary.color}`}>
                {summary.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    )
  } catch (error) {
    console.error("[Dashboard] Error:", error)

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">
            Welcome back, {session.user.name}
          </h1>
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-12 text-center">
          <p className="text-[var(--muted-foreground)]">Memuat data dashboard...</p>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">Menghubungkan ke database</p>
        </div>
      </div>
    )
  }
}
