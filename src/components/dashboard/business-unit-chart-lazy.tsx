"use client"

import dynamic from "next/dynamic"

const Chart = dynamic(() => import("./business-unit-chart").then((m) => m.BusinessUnitChart), {
  ssr: false,
  loading: () => (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
      <div className="h-4 w-40 bg-[var(--muted)] rounded animate-pulse mb-6" />
      <div className="h-64 bg-[var(--muted)] rounded animate-pulse" />
    </div>
  ),
})

interface BusinessUnitChartLazyProps {
  monthlyData: { month: string; revenue: number; expense: number }[]
  dailyData: { month: string; revenue: number; expense: number }[]
}

export default function BusinessUnitChartLazy({ monthlyData, dailyData }: BusinessUnitChartLazyProps) {
  return <Chart monthlyData={monthlyData} dailyData={dailyData} />
}
