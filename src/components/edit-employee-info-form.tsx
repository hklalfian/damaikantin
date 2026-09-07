"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Pencil, X } from "lucide-react"
import { DateInputWithPicker } from "@/components/date-input"
import { MoneyInputControlled } from "@/components/money-input"

export interface EditableEmployee {
  id: string
  employeeCode: string
  fullName: string
  position: string
  businessUnitId: string
  joinDate: string // "YYYY-MM-DD"
  birthDate: string // "YYYY-MM-DD" or ""
  phone: string
  address: string
  emergencyContact: string
  nikKtp: string
  nikKk: string
  salary: string // raw digits, "" when empty
  bonus: string
  notes: string
  showFinancial: boolean
}

interface BusinessUnit {
  id: string
  name: string
}

const inputClass =
  "w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"

export default function EditEmployeeInfoForm({
  employee,
  businessUnits,
  canEdit,
}: {
  employee: EditableEmployee
  businessUnits: BusinessUnit[]
  canEdit: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState("")

  const [form, setForm] = useState(employee)

  const set = (patch: Partial<EditableEmployee>) => setForm((f) => ({ ...f, ...patch }))

  const handleOpen = () => {
    setForm(employee) // discard any unsaved edits when re-opening
    setError("")
    setOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsSaving(true)
    try {
      const res = await fetch(`/api/employees/${employee.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          birthDate: form.birthDate || null,
          joinDate: form.joinDate,
          phone: form.phone,
          address: form.address,
          emergencyContact: form.emergencyContact,
          nikKtp: form.nikKtp,
          nikKk: form.nikKk,
          businessUnitId: form.businessUnitId,
          position: form.position,
          salary: form.salary || null,
          bonus: form.bonus || null,
          notes: form.notes,
        }),
      })
      const result = await res.json()
      if (!res.ok) {
        setError(result.error || "Gagal menyimpan perubahan")
        setIsSaving(false)
        return
      }
      setOpen(false)
      setIsSaving(false)
      router.refresh() // re-render the server detail page with DB values
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsSaving(false)
    }
  }

  if (!canEdit) return null

  if (!open) {
    return (
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-2 px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] transition-colors"
      >
        <Pencil size={14} /> Edit Info
      </button>
    )
  }

  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-lg font-semibold text-[var(--foreground)]">Edit Info Karyawan</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="p-1.5 rounded-md text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
          aria-label="Tutup"
        >
          <X size={18} />
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Nama Lengkap <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => set({ fullName: e.target.value })}
              required
              disabled={isSaving}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Posisi <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={form.position}
              onChange={(e) => set({ position: e.target.value })}
              required
              disabled={isSaving}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Business Unit</label>
            <select
              value={form.businessUnitId}
              onChange={(e) => set({ businessUnitId: e.target.value })}
              disabled={isSaving}
              className={inputClass}
            >
              {businessUnits.map((bu) => (
                <option key={bu.id} value={bu.id}>{bu.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Kode Karyawan</label>
            <input type="text" value={employee.employeeCode} disabled className={`${inputClass} opacity-60`} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Tanggal Bergabung <span className="text-red-500">*</span></label>
            <DateInputWithPicker
              value={form.joinDate}
              onValueChange={(iso) => set({ joinDate: iso })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Tanggal Lahir</label>
            <DateInputWithPicker
              value={form.birthDate}
              onValueChange={(iso) => set({ birthDate: iso })}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Telepon</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => set({ phone: e.target.value })}
              disabled={isSaving}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Kontak Darurat</label>
            <input
              type="text"
              value={form.emergencyContact}
              onChange={(e) => set({ emergencyContact: e.target.value })}
              disabled={isSaving}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Nomor KTP (NIK)</label>
            <input
              type="text"
              inputMode="numeric"
              value={form.nikKtp}
              onChange={(e) => set({ nikKtp: e.target.value.replace(/\D/g, "").slice(0, 16) })}
              disabled={isSaving}
              placeholder="16 digit"
              maxLength={16}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Nomor KK</label>
            <input
              type="text"
              inputMode="numeric"
              value={form.nikKk}
              onChange={(e) => set({ nikKk: e.target.value.replace(/\D/g, "").slice(0, 16) })}
              disabled={isSaving}
              placeholder="16 digit"
              maxLength={16}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Alamat</label>
          <textarea
            value={form.address}
            onChange={(e) => set({ address: e.target.value })}
            rows={2}
            disabled={isSaving}
            className={inputClass}
          />
        </div>

        {employee.showFinancial && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Gaji (Rp)</label>
              <MoneyInputControlled
                value={form.salary}
                onValueChange={(digits) => set({ salary: digits })}
                placeholder="0"
                disabled={isSaving}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Bonus (Rp)</label>
              <MoneyInputControlled
                value={form.bonus}
                onValueChange={(digits) => set({ bonus: digits })}
                placeholder="0"
                disabled={isSaving}
                className={inputClass}
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Catatan</label>
          <textarea
            value={form.notes}
            onChange={(e) => set({ notes: e.target.value })}
            rows={2}
            disabled={isSaving}
            className={inputClass}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving || form.joinDate === ""}
            className="px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] disabled:opacity-50 flex items-center gap-2"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />} Simpan
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            disabled={isSaving}
            className="px-4 py-2 border border-[var(--border)] text-[var(--foreground)] rounded-md text-sm font-medium hover:bg-[var(--muted)]"
          >
            Batal
          </button>
        </div>
      </form>
    </div>
  )
}
