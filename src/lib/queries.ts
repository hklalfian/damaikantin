import { unstable_cache } from "next/cache"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/db"
import { toWibDate, wibToday, addUtcDays } from "@/lib/wib"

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
 * Day-by-day income/expense for the last N days of one business unit
 * (business unit detail page, "Harian" chart mode). Historical days are
 * immutable, so caching is safe; today's slice refreshes via revalidate.
 */
export const getCachedDailySeriesByUnit = unstable_cache(
  async (unitId: string, days: number): Promise<MonthlyPoint[]> => {
    const rows = await prisma.$queryRaw<{ day: string; revenue: unknown; expense: unknown }[]>`
      SELECT
        TO_CHAR("transactionDate", 'YYYY-MM-DD') as day,
        SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) as revenue,
        SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as expense
      FROM (
        SELECT amount, "transactionDate", 'INCOME' as type FROM "Income"
        WHERE status = 'ACTIVE' AND "businessUnitId" = ${unitId}::uuid
          AND "transactionDate" >= CURRENT_DATE - ${days - 1}::int
        UNION ALL
        SELECT amount, "transactionDate", 'EXPENSE' as type FROM "Expense"
        WHERE status = 'ACTIVE' AND "businessUnitId" = ${unitId}::uuid
          AND "transactionDate" >= CURRENT_DATE - ${days - 1}::int
      ) combined
      GROUP BY "transactionDate"
      ORDER BY "transactionDate"
    `
    // Fill every calendar day so gaps render as zero-height (same approach as
    // the dashboard's current-month day series).
    const byDay = new Map(rows.map((r) => [r.day, r]))
    const today = wibToday()
    const series: MonthlyPoint[] = []
    for (let i = days - 1; i >= 0; i--) {
      const d = addUtcDays(today, -i)
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
      const row = byDay.get(key)
      series.push({
        month: key,
        revenue: row ? Number(row.revenue) || 0 : 0,
        expense: row ? Number(row.expense) || 0 : 0,
      })
    }
    return series
  },
  ["daily-series-by-unit"],
  {
    tags: [CACHE_TAGS.dashboardStats],
    revalidate: 300,
  }
)

/**
 * Income vs expense per month for the last 6 months. Historical months are
 * immutable, so a 5-minute cache is completely safe here.
 */
export type MonthlyChartData = {
  byBusinessUnit: { businessUnitId: string; total: number }[]
  daySeries: { day: number; revenue: number; expense: number }[]
}

/**
 * Current-month chart data for the dashboard: income totals per business unit
 * (for the revenue streams) plus a day-by-day income/expense series. Both are
 * rebuilt on every dashboard visit today even though historical days are
 * immutable; caching them for 2 minutes removes two scans per render.
 * `unitIds` keys the cache so scoped users (RELIABILITY) share entries too.
 */
export const getCachedMonthlyChart = unstable_cache(
  async (year: number, monthIndex: number, unitIds: string[] | null): Promise<MonthlyChartData> => {
    // transactionDate is a DATE column holding the WIB calendar date; month
    // boundaries must be UTC midnights so the previous month does not leak in.
    const startOfMonth = new Date(Date.UTC(year, monthIndex, 1))
    const endOfMonth = new Date(Date.UTC(year, monthIndex + 1, 1)) // exclusive
    const unitWhere =
      unitIds && unitIds.length > 0 ? { businessUnitId: { in: unitIds } } : {}
    const unitClause =
      unitIds && unitIds.length > 0
        ? Prisma.sql`AND "businessUnitId" IN (${Prisma.join(unitIds)})`
        : Prisma.empty

    const [byBusinessUnit, rawDays] = await Promise.all([
      prisma.income.groupBy({
        by: ["businessUnitId"],
        _sum: { amount: true },
        where: {
          status: "ACTIVE",
          transactionDate: { gte: startOfMonth, lt: endOfMonth },
          ...unitWhere,
        },
      }),
      prisma.$queryRaw<{ day: number; revenue: unknown; expense: unknown }[]>`
        SELECT
          EXTRACT(DAY FROM "transactionDate")::int as day,
          SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) as revenue,
          SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as expense
        FROM (
          SELECT amount, "transactionDate", 'INCOME' as type FROM "Income"
          WHERE status = 'ACTIVE'
            AND "transactionDate" >= ${startOfMonth}
            AND "transactionDate" < ${endOfMonth}
            ${unitClause}
        UNION ALL
          SELECT amount, "transactionDate", 'EXPENSE' as type FROM "Expense"
          WHERE status = 'ACTIVE'
            AND "transactionDate" >= ${startOfMonth}
            AND "transactionDate" < ${endOfMonth}
            ${unitClause}
        ) combined
        GROUP BY EXTRACT(DAY FROM "transactionDate")
        ORDER BY day
      `,
    ])

    return {
      byBusinessUnit: byBusinessUnit.map((row) => ({
        businessUnitId: row.businessUnitId,
        total: Number(row._sum.amount || 0),
      })),
      daySeries: rawDays.map((d) => ({
        day: d.day,
        revenue: Number(d.revenue) || 0,
        expense: Number(d.expense) || 0,
      })),
    }
  },
  ["monthly-dashboard-chart"],
  {
    tags: [CACHE_TAGS.dashboardStats],
    revalidate: 120,
  }
)

/**
 * Per-business-unit 6-month income/expense series (business unit detail page).
 * Historical months are immutable, so a 5-minute cache is safe; finance
 * mutations revalidate the "dashboard-stats" tag.
 */
export const getCached6MonthSeriesByUnit = unstable_cache(
  async (unitId: string): Promise<MonthlyPoint[]> => {
    const rows = await prisma.$queryRaw<{ month: string; revenue: unknown; expense: unknown }[]>`
      SELECT
        TO_CHAR("transactionDate", 'Mon') as month,
        SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) as revenue,
        SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as expense
      FROM (
        SELECT amount, "transactionDate", 'INCOME' as type FROM "Income"
        WHERE status = 'ACTIVE' AND "businessUnitId" = ${unitId}::uuid
          AND "transactionDate" >= NOW() - INTERVAL '6 months'
        UNION ALL
        SELECT amount, "transactionDate", 'EXPENSE' as type FROM "Expense"
        WHERE status = 'ACTIVE' AND "businessUnitId" = ${unitId}::uuid
          AND "transactionDate" >= NOW() - INTERVAL '6 months'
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
  ["six-month-series-by-unit"],
  {
    tags: [CACHE_TAGS.dashboardStats],
    revalidate: 300,
  }
)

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
    // "today" and "this month" mean the WIB calendar date/month (DATE columns
    // hold WIB dates), so boundaries use the UTC-midnight encoding — see lib/wib.ts.
    const startOfDay = toWibDate(new Date())
    const startOfMonth = new Date(Date.UTC(startOfDay.getUTCFullYear(), startOfDay.getUTCMonth(), 1))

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
