"use client"

import { useState } from "react"
import { formatCurrency } from "@/lib/utils"
import { Loader2 } from "lucide-react"

interface PayrollData {
  employeeName: string
  month: string
  daysInMonth: number
  basicSalary: number
  rateHarian: number
  absences: number
  potonganAbsensi: number
  totalLoanDeduction: number
  bonus: number
  sisaGaji: number
}

export default function PayrollTab({ employeeId }: { employeeId: string }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7)) // YYYY-MM
  const [payroll, setPayroll] = useState<PayrollData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const fetchPayroll = async () => {
    setLoading(true)
    setError("")
    try {
      const res = await fetch(`/api/employees/${employeeId}/payroll?month=${month}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Gagal mengambil data")
      setPayroll(json.data)
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError("An unknown error occurred")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 border border-[var(--border)] rounded-md text-sm"
        />
        <button
          onClick={fetchPayroll}
          className="px-4 py-2 bg-[#013434] text-white rounded-md text-sm hover:bg-[#072122]"
        >
          Lihat Gaji
        </button>
      </div>

      {loading && <Loader2 className="animate-spin text-[#013434]" />}
      {error && <p className="text-red-500 text-sm">{error}</p>}

      {payroll && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 space-y-4">
          <h3 className="font-bold text-lg">Slip Gaji - {payroll.month}</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Gaji Pokok:</span>
              <span>{formatCurrency(payroll.basicSalary)}</span>
            </div>
            <div className="flex justify-between">
              <span>Rate Harian ({payroll.daysInMonth} hari):</span>
              <span>{formatCurrency(payroll.rateHarian)}</span>
            </div>
            <div className="flex justify-between">
              <span>Potongan Absensi ({payroll.absences} hari):</span>
              <span>-{formatCurrency(payroll.potonganAbsensi)}</span>
            </div>
            <div className="flex justify-between">
              <span>Potongan Pinjaman:</span>
              <span>-{formatCurrency(payroll.totalLoanDeduction)}</span>
            </div>
            <div className="flex justify-between">
              <span>Bonus:</span>
              <span>+{formatCurrency(payroll.bonus)}</span>
            </div>
            <div className="border-t pt-2 mt-2 flex justify-between font-bold">
              <span>Sisa Gaji:</span>
              <span>{formatCurrency(payroll.sisaGaji)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
