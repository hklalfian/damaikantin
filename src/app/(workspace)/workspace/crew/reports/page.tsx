"use client"

import { useCallback, useEffect, useState } from "react"
import { FileText, Plus, Loader2 } from "lucide-react"

interface Report {
  id: string
  title: string
  type: string
  priority: string
  content: string
  status: string
  businessUnit: { name: string }
  createdAt: string
}

export default function CrewReportsPage() {
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [form, setForm] = useState({
    title: "",
    type: "DAILY_ACTIVITY",
    priority: "NORMAL",
    content: "",
    businessUnitId: "",
  })

  const fetchReports = useCallback(async () => {
    try {
      const res = await fetch("/api/reports?pageSize=50")
      const data = await res.json()
      if (data.success) {
        setReports(data.data.items)
      }
    } catch (err) {
      console.error("Failed to fetch reports:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Defer so setState is not called synchronously from the effect body
    // (react-hooks/set-state-in-effect)
    const id = setTimeout(() => {
      void fetchReports()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchReports])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitError("")
    setSubmitting(true)

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setSubmitError(data.error || "Gagal mengirim laporan. Silakan coba lagi.")
        return
      }

      setShowForm(false)
      setForm({ title: "", type: "DAILY_ACTIVITY", priority: "NORMAL", content: "", businessUnitId: "" })
      fetchReports()
    } catch (err) {
      console.error("Failed to submit report:", err)
      setSubmitError("Terjadi kesalahan. Silakan coba lagi.")
    } finally {
      setSubmitting(false)
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case "APPROVED": return "bg-emerald-100 text-emerald-700"
      case "REJECTED": return "bg-red-100 text-red-700"
      case "UNDER_REVIEW": return "bg-blue-100 text-blue-700"
      case "ACTION_REQUIRED": return "bg-amber-100 text-amber-700"
      default: return "bg-[var(--muted)] text-[var(--foreground)]"
    }
  }

  function getTypeLabel(type: string) {
    switch (type) {
      case "DAILY_ACTIVITY": return "Laporan Harian"
      case "OPERATIONAL_INCIDENT": return "Insiden Operasional"
      case "MAINTENANCE": return "Maintenance"
      case "FINANCIAL_SUMMARY": return "Ringkasan Keuangan"
      default: return type
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)] dark:text-[var(--foreground)]">Lapor Sama Pakwa</h1>
          <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)] mt-1">Kirim laporan ke manajemen</p>
        </div>
        <button
          onClick={() => {
            setSubmitError("")
            setShowForm(!showForm)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-[#013434] text-white rounded-lg text-sm font-medium hover:bg-[#072122] transition-colors"
        >
          <Plus size={16} />
          Kirim Laporan
        </button>
      </div>

      {/* Report Form */}
      {showForm && (
        <div className="bg-[var(--card)] dark:bg-[var(--card)] rounded-lg border border-[var(--border)] dark:border-[var(--sidebar-border)] p-6">
          <h3 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)] mb-4">Laporan Baru</h3>
          {submitError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {submitError}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] dark:text-[var(--muted-foreground)] mb-1">Judul</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                className="w-full px-3 py-2 border border-[var(--border)] dark:border-[var(--sidebar-border)] rounded-lg text-sm bg-[var(--card)] dark:bg-[var(--sidebar-accent)] text-[var(--foreground)] dark:text-[var(--foreground)]"
                placeholder="Judul laporan"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] dark:text-[var(--muted-foreground)] mb-1">Tipe</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--border)] dark:border-[var(--sidebar-border)] rounded-lg text-sm bg-[var(--card)] dark:bg-[var(--sidebar-accent)] text-[var(--foreground)] dark:text-[var(--foreground)]"
                >
                  <option value="DAILY_ACTIVITY">Laporan Harian</option>
                  <option value="OPERATIONAL_INCIDENT">Insiden Operasional</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] dark:text-[var(--muted-foreground)] mb-1">Prioritas</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--border)] dark:border-[var(--sidebar-border)] rounded-lg text-sm bg-[var(--card)] dark:bg-[var(--sidebar-accent)] text-[var(--foreground)] dark:text-[var(--foreground)]"
                >
                  <option value="LOW">Rendah</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">Tinggi</option>
                  <option value="CRITICAL">Kritis</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] dark:text-[var(--muted-foreground)] mb-1">Isi Laporan</label>
              <textarea
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                required
                rows={4}
                className="w-full px-3 py-2 border border-[var(--border)] dark:border-[var(--sidebar-border)] rounded-lg text-sm bg-[var(--card)] dark:bg-[var(--sidebar-accent)] text-[var(--foreground)] dark:text-[var(--foreground)]"
                placeholder="Jelaskan situasi, aktivitas, atau masalah yang perlu dilaporkan..."
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)] hover:bg-[var(--muted)] dark:hover:bg-[var(--sidebar-accent)] rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-[#013434] text-white rounded-lg text-sm font-medium hover:bg-[#072122] disabled:opacity-50 flex items-center gap-2"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
                Kirim
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reports List */}
      <div className="bg-[var(--card)] dark:bg-[var(--card)] rounded-lg border border-[var(--border)] dark:border-[var(--sidebar-border)]">
        <div className="p-4 border-b border-[var(--border)] dark:border-[var(--sidebar-border)]">
          <h3 className="text-sm font-medium text-[var(--foreground)] dark:text-[var(--muted-foreground)]">Daftar Laporan</h3>
        </div>
        {loading ? (
          <div className="p-8 text-center">
            <Loader2 className="animate-spin text-[#013434] mx-auto" size={24} />
          </div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            Belum ada laporan.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] dark:divide-[var(--sidebar-border)]">
            {reports.map((report) => (
              <div key={report.id} className="p-4 hover:bg-[var(--muted)] dark:hover:bg-[var(--sidebar-accent)]/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">{report.title}</p>
                    <p className="text-xs text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)] mt-1">
                      {getTypeLabel(report.type)} • {report.businessUnit.name} • {new Date(report.createdAt).toLocaleDateString("id-ID")}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)] mt-2 line-clamp-2">{report.content}</p>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full ml-3 flex-shrink-0 ${getStatusColor(report.status)}`}>
                    {report.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
