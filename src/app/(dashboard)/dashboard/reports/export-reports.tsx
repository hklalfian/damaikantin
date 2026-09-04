"use client"

import { useState } from "react"
import { FileText, Download, Loader2 } from "lucide-react"
import { formatWibDate } from "@/lib/wib"

const REPORT_OPTIONS = [
  { id: "finance", name: "Laporan Keuangan", description: "Ringkasan pemasukan dan pengeluaran" },
  { id: "income", name: "Laporan Pemasukan", description: "Detail semua pemasukan" },
  { id: "expense", name: "Laporan Pengeluaran", description: "Detail semua pengeluaran" },
  { id: "employees", name: "Laporan Karyawan", description: "Data seluruh karyawan" },
  { id: "attendance", name: "Laporan Absensi", description: "Rekap absensi karyawan" },
  { id: "loans", name: "Laporan Pinjaman", description: "Status pinjaman karyawan" },
  { id: "assets", name: "Laporan Aset", description: "Daftar seluruh aset" },
]

export default function ExportReports() {
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [dateRange, setDateRange] = useState({ start: "", end: "" })
  const [format, setFormat] = useState<"pdf" | "excel">("pdf")

  const handleExport = async (reportType: string) => {
    setLoading(reportType)
    setError("")
    try {
      const response = await fetch("/api/exports/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          reportType,
          startDate: dateRange.start || undefined,
          endDate: dateRange.end || undefined,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(data.error || "Gagal generate laporan")
        return
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `DAMAI_KANTIN_${reportType.toUpperCase()}_${formatWibDate(new Date())}.${format === "pdf" ? "pdf" : "xlsx"}`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error("Export failed:", err)
      setError("Terjadi kesalahan saat export")
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--foreground)]">Export Laporan</h2>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Generate laporan dan export</p>
      </div>

      {/* Export Settings */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <h3 className="text-lg font-semibold text-[var(--foreground)] mb-4">Pengaturan Export</h3>
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Dari Tanggal</label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Sampai Tanggal</label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as "pdf" | "excel")}
              className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
            >
              <option value="pdf">PDF</option>
              <option value="excel">Excel</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      {/* Reports List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORT_OPTIONS.map((report) => (
          <div key={report.id} className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="bg-[var(--muted)] p-2 rounded-md">
                  <FileText size={20} className="text-[var(--muted-foreground)]" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[var(--foreground)]">{report.name}</h4>
                  <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{report.description}</p>
                </div>
              </div>
              <button
                onClick={() => handleExport(report.id)}
                disabled={loading === report.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#013434] text-white rounded-md text-xs font-medium hover:bg-[#072122] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading === report.id ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Download size={12} />
                )}
                Export {format.toUpperCase()}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
