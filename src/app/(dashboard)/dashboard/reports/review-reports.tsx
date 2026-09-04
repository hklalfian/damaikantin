"use client"

import { useEffect, useState } from "react"
import { Loader2, FileText, ChevronDown, ChevronUp } from "lucide-react"

interface IncomingReport {
  id: string
  title: string
  type: string
  priority: string
  content: string
  status: string
  createdAt: string
  businessUnit: { name: string; code: string }
  author: { name: string }
}

const STATUS_OPTIONS = [
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ACTION_REQUIRED", label: "Action Required" },
]

const STATUS_STYLES: Record<string, string> = {
  SUBMITTED: "bg-blue-100 text-blue-700",
  UNDER_REVIEW: "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  ACTION_REQUIRED: "bg-orange-100 text-orange-700",
}

const TYPE_LABELS: Record<string, string> = {
  DAILY_ACTIVITY: "Laporan Harian",
  OPERATIONAL_INCIDENT: "Insiden Operasional",
  MAINTENANCE: "Maintenance",
  FINANCIAL_SUMMARY: "Ringkasan Keuangan",
}

export default function ReviewReports() {
  const [reports, setReports] = useState<IncomingReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, { status: string; reviewNotes: string }>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [saveError, setSaveError] = useState("")

  async function fetchReports() {
    setLoading(true)
    try {
      const qs = statusFilter ? `&status=${statusFilter}` : ""
      const res = await fetch(`/api/reports?pageSize=100${qs}`)
      const data = await res.json()
      if (data.success) {
        setReports(data.data.items || [])
      } else {
        setError(data.error || "Gagal memuat laporan")
      }
    } catch {
      setError("Terjadi kesalahan saat memuat laporan")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Defer the first render tick so setState inside the fetch is not called
    // synchronously from the effect body (react-hooks/set-state-in-effect)
    const id = setTimeout(() => {
      void fetchReports()
    }, 0)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter])

  async function handleSave(report: IncomingReport) {
    const draft = drafts[report.id]
    if (!draft) return
    setSavingId(report.id)
    setSaveError("")
    try {
      const res = await fetch(`/api/reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setSaveError(data.error || "Gagal menyimpan review")
        return
      }
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[report.id]
        return next
      })
      await fetchReports()
    } catch {
      setSaveError("Terjadi kesalahan. Silakan coba lagi.")
    } finally {
      setSavingId(null)
    }
  }

  function getDraft(report: IncomingReport) {
    return drafts[report.id] || { status: report.status, reviewNotes: "" }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[var(--foreground)]">Tinjau Laporan Masuk</h2>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Review laporan dari crew / lapangan</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
        >
          <option value="">Semua Status</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}
      {saveError && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">{saveError}</div>
      )}

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center">
            <Loader2 size={24} className="animate-spin mx-auto text-[var(--muted-foreground)]" />
          </div>
        ) : reports.length === 0 ? (
          <div className="p-10 text-center text-[var(--muted-foreground)] text-sm">
            Belum ada laporan{statusFilter ? ` dengan status ${statusFilter}` : ""}.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {reports.map((report) => {
              const draft = getDraft(report)
              const isExpanded = expandedId === report.id
              return (
                <div key={report.id} className="p-4">
                  <button
                    className="w-full flex items-start justify-between gap-3 text-left"
                    onClick={() => setExpandedId(isExpanded ? null : report.id)}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="p-2 rounded-md bg-[var(--muted)] text-[var(--muted-foreground)] flex-shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--foreground)] truncate">{report.title}</p>
                        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {TYPE_LABELS[report.type] || report.type} • {report.businessUnit.name} • {report.author.name} •{" "}
                          {new Date(report.createdAt).toLocaleDateString("id-ID")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[report.status] || "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                        {report.status}
                      </span>
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="mt-3 pl-9">
                      <div className="bg-[var(--muted)]/50 rounded-lg border border-[var(--border)] p-3">
                        <p className="text-sm whitespace-pre-wrap text-[var(--foreground)]">{report.content}</p>
                      </div>
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">Status</label>
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setDrafts((prev) => ({ ...prev, [report.id]: { ...draft, status: e.target.value } }))
                            }
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434]"
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">Catatan Review</label>
                          <input
                            type="text"
                            value={draft.reviewNotes}
                            onChange={(e) =>
                              setDrafts((prev) => ({ ...prev, [report.id]: { ...draft, reviewNotes: e.target.value } }))
                            }
                            placeholder="Catatan untuk pelapor"
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434]"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <button
                          onClick={() => handleSave(report)}
                          disabled={savingId === report.id || (draft.status === report.status && !draft.reviewNotes)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] disabled:opacity-50 transition-colors"
                        >
                          {savingId === report.id && <Loader2 size={14} className="animate-spin" />}
                          Simpan Review
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
