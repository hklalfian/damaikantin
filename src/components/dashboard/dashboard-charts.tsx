"use client"

import dynamic from "next/dynamic"
import { RevenueStreams } from "./revenue-streams"

// recharts (≈350 KB) di-load terpisah & async agar halaman dashboard
// (KPI + konten lain) tetap ringan saat interaktif pertama.
const RevenueChartLazy = dynamic(() => import("./revenue-chart").then((m) => m.RevenueChart), {
  ssr: false,
  loading: () => (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
      <div className="h-4 w-48 bg-[var(--muted)] rounded animate-pulse mb-6" />
      <div className="h-72 bg-[var(--muted)] rounded animate-pulse" />
    </div>
  ),
})

interface Stream {
  category: string
  label: string
  revenue: number
  percentage: number
  icon: string
  color: string
}

interface DashboardChartsProps {
  chartData: { month: string; revenue: number; expense: number }[]
  chartTitle: string
  chartSubtitle: string
  streams: Stream[]
}

export default function DashboardCharts({ chartData, chartTitle, chartSubtitle, streams }: DashboardChartsProps) {
  return (
    <>
      <RevenueChartLazy data={chartData} title={chartTitle} subtitle={chartSubtitle} />
      <RevenueStreams streams={streams} />
    </>
  )
}
