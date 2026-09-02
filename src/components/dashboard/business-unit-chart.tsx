"use client"

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface BusinessUnitChartProps {
  data: { month: string; revenue: number; expense: number }[]
  title?: string
  subtitle?: string
}

export function BusinessUnitChart({
  data,
  title = "Pertumbuhan Revenue",
  subtitle = "Tren 6 bulan terakhir",
}: BusinessUnitChartProps) {
  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-[var(--foreground)]">{title}</h3>
          <p className="text-sm text-[var(--muted-foreground)]">{subtitle}</p>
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
