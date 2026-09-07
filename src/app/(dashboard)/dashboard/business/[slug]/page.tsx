import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency } from "@/lib/utils"
import { hasPermission, getScopeLevel } from "@/lib/permissions"
import { getSession } from "@/lib/auth-helpers"
import { getCached6MonthSeriesByUnit, getCachedDailySeriesByUnit } from "@/lib/queries"
import { toWibDate } from "@/lib/wib"
import { TrendingUp, TrendingDown, Users, Package } from "lucide-react"
import BusinessUnitChartLazy from "@/components/dashboard/business-unit-chart-lazy"

const SLUG_MAP: Record<string, string> = {
  "cafe-dapur": "CAFE_DAPUR",
  "market": "MARKET",
  "flying-fox": "FLYING_FOX",
  "atv-scooter": "ATV_SCOOTER",
  "atv-scooter-trail": "ATV_SCOOTER",
  "kolam-renang": "KOLAM_RENANG",
  "archery": "ARCHERY",
  "mini-golf": "MINI_GOLF",
  "radio-control": "RADIO_CONTROL",
}

const NAME_MAP: Record<string, string> = {
  "cafe-dapur": "Cafe & Dapur",
  "market": "Market",
  "flying-fox": "Flying Fox",
  "atv-scooter": "ATV & Scooter",
  "atv-scooter-trail": "ATV Trail & Scooter",
  "kolam-renang": "Kolam Renang",
  "archery": "Archery",
  "mini-golf": "Mini Golf",
  "radio-control": "Radio Control",
}

export default async function BusinessUnitPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const role = session.user.role
  if (!hasPermission(role, "business.view")) {
    redirect("/dashboard")
  }

  const { slug } = await params
  const unitCode = SLUG_MAP[slug]
  if (!unitCode) notFound()

  const unit = await prisma.businessUnit.findUnique({ where: { code: unitCode } })
  if (!unit) notFound()

  // Scoped users may only open their assigned units
  if (
    getScopeLevel(role) !== "global" &&
    session.user.businessUnitIds.length > 0 &&
    !session.user.businessUnitIds.includes(unit.id)
  ) {
    notFound()
  }

  // Month boundary uses the WIB calendar (DATE columns store WIB dates) — see lib/wib.ts.
  const wibToday = toWibDate(new Date())
  const startOfMonth = new Date(Date.UTC(wibToday.getUTCFullYear(), wibToday.getUTCMonth(), 1))

  const [incomeResult, expenseResult, employeeCount, assetCount] = await Promise.all([
    prisma.income.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { businessUnitId: unit.id, status: "ACTIVE", transactionDate: { gte: startOfMonth } },
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { businessUnitId: unit.id, status: "ACTIVE", transactionDate: { gte: startOfMonth } },
    }),
    prisma.employee.count({ where: { businessUnitId: unit.id, employmentStatus: "ACTIVE" } }),
    prisma.asset.count({ where: { businessUnitId: unit.id, status: "ACTIVE" } }),
  ])

  const totalIncome = Number(incomeResult._sum.amount || 0)
  const totalExpense = Number(expenseResult._sum.amount || 0)
  const net = totalIncome - totalExpense

  // Fetch 6-month (Bulanan) + 30-day (Harian) data for the chart. Both are
  // cached — history is immutable and finance mutations revalidate the tag.
  const [monthlyData, dailyData] = await Promise.all([
    getCached6MonthSeriesByUnit(unit.id),
    getCachedDailySeriesByUnit(unit.id, 30),
  ])

  const monthlyChartData = monthlyData.map((d) => ({
    month: d.month,
    revenue: Number(d.revenue) || 0,
    expense: Number(d.expense) || 0,
  }))
  const dailyChartData = dailyData.map((d) => ({
    month: d.month,
    revenue: Number(d.revenue) || 0,
    expense: Number(d.expense) || 0,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">{NAME_MAP[slug] || unit.name}</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Dashboard bisnis unit</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Pemasukan</span>
            <div className="bg-emerald-50 text-emerald-600 p-2 rounded-md"><TrendingUp size={18} /></div>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Pengeluaran</span>
            <div className="bg-red-50 text-red-600 p-2 rounded-md"><TrendingDown size={18} /></div>
          </div>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(totalExpense)}</p>
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Karyawan</span>
            <div className="bg-blue-50 text-blue-600 p-2 rounded-md"><Users size={18} /></div>
          </div>
          <p className="text-2xl font-bold text-blue-600">{employeeCount}</p>
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Asset</span>
            <div className="bg-purple-50 text-purple-600 p-2 rounded-md"><Package size={18} /></div>
          </div>
          <p className="text-2xl font-bold text-purple-600">{assetCount}</p>
        </div>
      </div>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-[var(--muted-foreground)]">Net Cash Flow Bulan Ini</span>
          <span className={`text-2xl font-bold ${net >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCurrency(net)}</span>
        </div>
      </div>

      {/* Revenue Growth Chart (di-load async agar halaman tetap ringan) */}
      <BusinessUnitChartLazy monthlyData={monthlyChartData} dailyData={dailyChartData} />
    </div>
  )
}
