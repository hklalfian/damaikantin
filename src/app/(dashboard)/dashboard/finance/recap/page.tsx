"use client"

import { useCallback, useEffect, useState } from "react"
import { formatCurrency } from "@/lib/utils"
import { formatWibDate } from "@/lib/wib"
import { Calendar, TrendingUp, TrendingDown, Wallet } from "lucide-react"

interface RecapData {
  totalIncome: number
  totalExpense: number
  netCashFlow: number
  incomeCount: number
  expenseCount: number
  breakdownByUnit?: Array<{
    businessUnitName: string
    income: number
    expense: number
    net: number
  }>
}

export default function RecapPage() {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("daily")
  const [date, setDate] = useState(() => formatWibDate(new Date()))
  const [data, setData] = useState<RecapData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchRecap = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ period, date })
      const res = await fetch(`/api/finance/recap?${params}`)
      const result = await res.json()
      if (result.success) {
        setData(result.data)
      }
    } catch (err) {
      console.error("Failed to fetch recap:", err)
    } finally {
      setLoading(false)
    }
  }, [period, date])

  useEffect(() => {
    // Defer the first render tick so setState inside the fetch is not called
    // synchronously from the effect body (react-hooks/set-state-in-effect)
    const id = setTimeout(() => {
      void fetchRecap()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchRecap])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Rekap</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Rekapitulasi keuangan</p>
      </div>

      {/* Controls */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex gap-2">
            {(["daily", "weekly", "monthly"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  period === p
                    ? "bg-[#013434] text-white"
                    : "bg-[var(--muted)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                }`}
              >
                {p === "daily" ? "Harian" : p === "weekly" ? "Mingguan" : "Bulanan"}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-12 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#013434] mx-auto" />
          <p className="text-sm text-[var(--muted-foreground)] mt-4">Memuat data...</p>
        </div>
      ) : data ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-[var(--muted-foreground)]">Total Pemasukan</span>
                <div className="bg-emerald-50 text-emerald-600 p-2 rounded-md">
                  <TrendingUp size={20} />
                </div>
              </div>
              <p className="text-2xl font-bold text-emerald-600">
                {formatCurrency(data.totalIncome)}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">{data.incomeCount} transaksi</p>
            </div>

            <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-[var(--muted-foreground)]">Total Pengeluaran</span>
                <div className="bg-red-50 text-red-600 p-2 rounded-md">
                  <TrendingDown size={20} />
                </div>
              </div>
              <p className="text-2xl font-bold text-red-600">
                {formatCurrency(data.totalExpense)}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">{data.expenseCount} transaksi</p>
            </div>

            <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-[var(--muted-foreground)]">Net Cash Flow</span>
                <div className={`${data.netCashFlow >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"} p-2 rounded-md`}>
                  <Wallet size={20} />
                </div>
              </div>
              <p className={`text-2xl font-bold ${data.netCashFlow >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {formatCurrency(data.netCashFlow)}
              </p>
            </div>
          </div>

          {/* Breakdown by Unit */}
          {data.breakdownByUnit && data.breakdownByUnit.length > 0 && (
            <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
              <h3 className="text-lg font-semibold text-[var(--foreground)] mb-4">
                Breakdown per Business Unit
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[var(--muted)] border-b border-[var(--border)]">
                      <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Business Unit</th>
                      <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Pemasukan</th>
                      <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Pengeluaran</th>
                      <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {data.breakdownByUnit.map((unit) => (
                      <tr key={unit.businessUnitName} className="hover:bg-[var(--muted)]">
                        <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                          {unit.businessUnitName}
                        </td>
                        <td className="px-4 py-3 text-right text-emerald-600">
                          {formatCurrency(unit.income)}
                        </td>
                        <td className="px-4 py-3 text-right text-red-600">
                          {formatCurrency(unit.expense)}
                        </td>
                        <td className={`px-4 py-3 text-right font-medium ${unit.net >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                          {formatCurrency(unit.net)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-12 text-center">
          <Calendar size={40} className="text-[var(--muted-foreground)] mx-auto mb-4" />
          <p className="text-[var(--muted-foreground)]">Tidak ada data untuk periode ini.</p>
        </div>
      )}
    </div>
  )
}
