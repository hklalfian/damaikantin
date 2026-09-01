"use client"

import { useState } from "react"
import { Trash2, Loader2 } from "lucide-react"

interface DeleteEmployeeButtonProps {
  employeeId: string
  employeeName: string
}

export default function DeleteEmployeeButton({ employeeId, employeeName }: DeleteEmployeeButtonProps) {
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    setLoading(true)
    try {
      const res = await fetch(`/api/employees/${employeeId}`, {
        method: "DELETE",
      })

      if (res.ok) {
        window.location.reload()
      } else {
        const data = await res.json()
        alert(data.error || "Gagal menghapus karyawan")
      }
    } catch {
      alert("Terjadi kesalahan")
    } finally {
      setLoading(false)
      setShowConfirm(false)
    }
  }

  if (showConfirm) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-red-600">Yakin?</span>
        <button
          onClick={handleDelete}
          disabled={loading}
          className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
        >
          {loading ? <Loader2 size={12} className="animate-spin" /> : "Ya"}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          className="px-2 py-1 text-xs bg-[var(--muted)] text-[var(--foreground)] rounded hover:bg-[var(--muted)]"
        >
          Batal
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="p-1.5 text-[var(--muted-foreground)] hover:text-red-600 hover:bg-red-50 rounded transition-colors"
      title={`Nonaktifkan ${employeeName}`}
    >
      <Trash2 size={14} />
    </button>
  )
}
