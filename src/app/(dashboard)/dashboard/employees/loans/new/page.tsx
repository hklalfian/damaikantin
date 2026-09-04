"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { MoneyInputControlled } from "@/components/money-input"
import { formatWibDate } from "@/lib/wib"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"

interface EmployeeOption {
  id: string
  fullName: string
  employeeCode: string
  employmentStatus: string
}

export default function NewLoanPage() {
  const router = useRouter()
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    employeeId: "",
    loanDate: formatWibDate(new Date()),
    principalAmount: "",
    notes: "",
  })
  const [employees, setEmployees] = useState<EmployeeOption[]>([])

  useEffect(() => {
    fetch("/api/employees?pageSize=500&employmentStatus=ACTIVE")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setEmployees(data.data.items || [])
      })
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsSubmitting(true)
    try {
      const response = await fetch("/api/employees/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          principalAmount: Number(formData.principalAmount.replace(/\D/g, "") || 0),
        }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || "Gagal menyimpan data")
        setIsSubmitting(false)
        return
      }
      router.push("/dashboard/employees/loans")
      router.refresh()
    } catch {
      setError("Terjadi kesalahan.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link href="/dashboard/employees/loans" className="inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] mb-4">
          <ArrowLeft size={14} /> Kembali
        </Link>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Tambah Pinjaman</h1>
      </div>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        {error && <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Karyawan <span className="text-red-500">*</span></label>
              <select
                value={formData.employeeId}
                onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                required
                className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
              >
                <option value="">Pilih Karyawan</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.employeeCode} - {emp.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Tanggal Pinjam <span className="text-red-500">*</span></label>
              <input type="date" value={formData.loanDate} onChange={(e) => setFormData({ ...formData, loanDate: e.target.value })} required className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Jumlah Pokok (Rp) <span className="text-red-500">*</span></label>
            <MoneyInputControlled value={formData.principalAmount} onValueChange={(d) => setFormData({ ...formData, principalAmount: d })} placeholder="0" className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Catatan</label>
            <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={2} className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 size={14} className="animate-spin" />} Simpan
            </button>
            <Link href="/dashboard/employees/loans" className="px-4 py-2 border border-[var(--border)] text-[var(--foreground)] rounded-md text-sm font-medium hover:bg-[var(--muted)]">Batal</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
