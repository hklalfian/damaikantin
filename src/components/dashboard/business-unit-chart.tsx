"use client"

import { useState } from "react"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface ChartPoint {
  // "YYYY-MM-DD" in daily mode, short month name ("Jan") in monthly mode
  month: string
  revenue: number
  expense: number
}

interface BusinessUnitChartProps {
  monthlyData: ChartPoint[]
  dailyData: ChartPoint[]
  title?: string
  subtitle?: string
}

const ID_MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
]

/** "YYYY-MM-DD" -> "9 Sep" (day-of-month + Indonesian short month). */
function formatDayLabel(isoDate: string): string {
  const day = Number(isoDate.slice(8, 10))
  const monthIndex = Number(isoDate.slice(5, 7)) - 1
  return `${day} ${ID_MONTHS_SHORT[monthIndex] ?? ""}`
}

/** "YYYY-MM-DD" -> "9 September 2026" for the daily-mode tooltip. */
function formatFullDate(isoDate: string): string {
  const ID_MONTHS_FULL = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ]
  const day = Number(isoDate.slice(8, 10))
  const monthIndex = Number(isoDate.slice(5, 7)) - 1
  const year = Number(isoDate.slice(0, 4))
  return `${day} ${ID_MONTHS_FULL[monthIndex] ?? ""} ${year}`
}

export function BusinessUnitChart({
  monthlyData,
  dailyData,
  title = "Pertumbuhan Revenue",
  subtitle = "Tren 6 bulan terakhir",
}: BusinessUnitChartProps) {
  const [mode, setMode] = useState<"daily" | "monthly">("monthly")

  const isDaily = mode === "daily"
  const subtitleText = isDaily ? "30 hari terakhir" : subtitle

  // Daily points carry their ISO date as the x key so tooltips can show the
  // full date; the axis shows a compact "9 Sep" label. String slice (not
  // Date parsing) keeps this free of timezone surprises.
  const data = isDaily
    ? dailyData.map((p) => ({ ...p, month: formatDayLabel(p.month), fullDate: p.month }))
    : monthlyData

  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h3 className="text-lg font-semibold text-[var(--foreground)]">{title}</h3>
          <p className="text-sm text-[var(--muted-foreground)]">{subtitleText}</p>
        </div>
        <div className="flex gap-2">
          {(["daily", "monthly"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                mode === m
                  ? "bg-[#013434] text-white"
                  : "bg-[var(--muted)] text-[var(--foreground)] hover:brightness-95"
              }`}
            >
              {m === "daily" ? "Harian" : "Bulanan"}
            </button>
          ))}
        </div>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorUnitRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#013434" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#013434" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorUnitExpense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
              axisLine={{ stroke: "var(--border)" }}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(value) => [`Rp ${Number(value).toLocaleString("id-ID")}`, ""]}
              labelFormatter={
                isDaily
                  ? (_label, payload) => {
                      const point = payload?.[0]?.payload as { fullDate?: string } | undefined
                      return point?.fullDate ? formatFullDate(point.fullDate) : String(_label)
                    }
                  : undefined
              }
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#013434"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorUnitRevenue)"
              name="Pemasukan"
            />
            <Area
              type="monotone"
              dataKey="expense"
              stroke="#ef4444"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorUnitExpense)"
              name="Pengeluaran"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-6 mt-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#013434]" />
          <span className="text-sm text-[var(--muted-foreground)]">Pemasukan</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <span className="text-sm text-[var(--muted-foreground)]">Pengeluaran</span>
        </div>
      </div>
    </div>
  )
}
