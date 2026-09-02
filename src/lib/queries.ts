import { unstable_cache } from "next/cache"
import { prisma } from "@/lib/db"

/**
 * Cached data helpers.
 *
 * These tables change rarely, so caching them removes a full DB round-trip
 * from every page render (big win when the DB is in another region).
 * Mutations call `revalidateTag()` to keep the cache fresh (see lib/mutations.ts).
 */

const CACHE_TAGS = {
  businessUnits: "business-units",
  dashboardStats: "dashboard-stats",
} as const

export type CachedBusinessUnit = {
  id: string
  name: string
  code: string
  status: string
}

/**
 * Business units are a tiny, rarely-changing reference table —
 * cache for 5 minutes and revalidate on-demand after mutations.
 */
export const getBusinessUnits = unstable_cache(
  async (): Promise<CachedBusinessUnit[]> => {
    return prisma.businessUnit.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, status: true },
    })
  },
  ["business-units-list"],
  {
    tags: [CACHE_TAGS.businessUnits],
    revalidate: 300,
  }
)

export type MonthlyPoint = { month: string; revenue: number; expense: number }

/**
 * Income vs expense per month for the last 6 months. Historical months are
 * immutable, so a 5-minute cache is completely safe here.
 */
export const getCached6MonthSeries = unstable_cache(
  async (): Promise<MonthlyPoint[]> => {
    const rows = await prisma.$queryRaw<{ month: string; revenue: unknown; expense: unknown }[]>`
      SELECT
        TO_CHAR("transactionDate", 'Mon') as month,
        SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) as revenue,
        SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as expense
      FROM (
        SELECT amount, "transactionDate", 'INCOME' as type FROM "Income" WHERE status = 'ACTIVE' AND "transactionDate" >= NOW() - INTERVAL '6 months'
        UNION ALL
        SELECT amount, "transactionDate", 'EXPENSE' as type FROM "Expense" WHERE status = 'ACTIVE' AND "transactionDate" >= NOW() - INTERVAL '6 months'
      ) combined
      GROUP BY TO_CHAR("transactionDate", 'Mon'), DATE_TRUNC('month', "transactionDate")
      ORDER BY DATE_TRUNC('month', "transactionDate")
    `
    return rows.map((d) => ({
      month: d.month,
      revenue: Number(d.revenue) || 0,
      expense: Number(d.expense) || 0,
    }))
  },
  ["six-month-series"],
  {
    tags: [CACHE_TAGS.dashboardStats],
    revalidate: 300,
  }
)

export interface DashboardStats {
  dailyIncome: number
  dailyExpense: number
  monthlyIncome: number
  monthlyExpense: number
  totalEmployees: number
  activeAssets: number
  pendingLoans: number
  businessUnits: CachedBusinessUnit[]
}

/**
 * KPI aggregates for the dashboard. Cached briefly (30s) so rapid
 * navigation between dashboard pages doesn't re-run 8 aggregate queries
 * against a remote DB on every click. Fresh data still appears within
 * 30 seconds, and mutations call revalidateTag("dashboard-stats").
 */
export const getDashboardStats = unstable_cache(
  async (): Promise<DashboardStats> => {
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
      businessUnits,
    ] = await Promise.all([
      prisma.income.aggregate({
        _sum: { amount: true },
        where: { transactionDate: { gte: startOfDay }, status: "ACTIVE" },
      }),
      prisma.expense.aggregate({
        _sum: { amount: true },
        where: { transactionDate: { gte: startOfDay }, status: "ACTIVE" },
      }),
      prisma.income.aggregate({
        _sum: { amount: true },
        where: { transactionDate: { gte: startOfMonth }, status: "ACTIVE" },
      }),
      prisma.expense.aggregate({
        _sum: { amount: true },
        where: { transactionDate: { gte: startOfMonth }, status: "ACTIVE" },
      }),
      prisma.employee.count({ where: { employmentStatus: "ACTIVE" } }),
      prisma.asset.count({ where: { status: "ACTIVE" } }),
      prisma.employeeLoan.count({
        where: { status: { in: ["ACTIVE", "PARTIALLY_PAID", "APPROVED"] } },
      }),
      getBusinessUnits(),
    ])

    return {
      dailyIncome: Number(dailyIncome._sum.amount || 0),
      dailyExpense: Number(dailyExpense._sum.amount || 0),
      monthlyIncome: Number(monthlyIncome._sum.amount || 0),
      monthlyExpense: Number(monthlyExpense._sum.amount || 0),
      totalEmployees,
      activeAssets,
      pendingLoans,
      businessUnits,
    }
  },
  ["dashboard-stats"],
  {
    tags: [CACHE_TAGS.dashboardStats, CACHE_TAGS.businessUnits],
    revalidate: 30,
  }
)
