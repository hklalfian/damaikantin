"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import CurrencyInput from "@/components/ui/currency-input"

interface BusinessUnit {
  id: string
  name: string
}

export default function AddEmployeeForm({ businessUnits }: { businessUnits: BusinessUnit[] }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const data: Record<string, unknown> = {
      employeeCode: formData.get("employeeCode"),
      fullName: formData.get("fullName"),
      businessUnitId: formData.get("businessUnitId"),
      position: formData.get("position"),
      role: formData.get("position"),
      joinDate: formData.get("joinDate"),
      phone: formData.get("phone") || null,
      address: formData.get("address") || null,
      emergencyContact: formData.get("emergencyContact") || null,
      salary: formData.get("salary") || null,
      notes: formData.get("notes") || null,
      employmentStatus: "ACTIVE",
    }

    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      const result = await res.json()

      if (!res.ok) {
        setError(result.error || "Gagal menyimpan data")
        setIsLoading(false)
        return
      }

      router.push("/dashboard/employees")
      router.refresh()
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/employees"
          className="p-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Tambah Karyawan</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Tambah data karyawan baru</p>
        </div>
      </div>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6 max-w-2xl">
        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Kode Karyawan *
              </label>
              <input
                type="text"
                name="employeeCode"
                required
                disabled={isLoading}
                placeholder="EMP013"
                className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                  focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Nama Lengkap *
              </label>
              <input
                type="text"
                name="fullName"
                required
                disabled={isLoading}
                placeholder="Nama karyawan"
                className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                  focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Business Unit *
              </label>
              <select
                name="businessUnitId"
                required
                disabled={isLoading}
                className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                  focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              >
                <option value="">Pilih Business Unit</option>
                {businessUnits.map((unit) => (
                  <option key={unit.id} value={unit.id}>{unit.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Posisi *
              </label>
              <input
                type="text"
                name="position"
                required
                disabled={isLoading}
                placeholder="Chef, Kasir, Waiters..."
                className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                  focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Tanggal Bergabung *
              </label>
              <input
                type="date"
                name="joinDate"
                required
                disabled={isLoading}
                defaultValue={new Date().toISOString().split("T")[0]}
                className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                  focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Nomor Telepon
              </label>
              <input
                type="text"
                name="phone"
                disabled={isLoading}
                placeholder="08xxxxxxxxxx"
                className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                  focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Alamat
            </label>
            <textarea
              name="address"
              rows={2}
              disabled={isLoading}
              placeholder="Alamat lengkap"
              className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Kontak Darurat
              </label>
              <input
                type="text"
                name="emergencyContact"
                disabled={isLoading}
                placeholder="Nama / nomor telepon"
                className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                  focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Gaji (Rp)
              </label>
              <CurrencyInput
                name="salary"
                value={undefined}
                onChange={() => {}}
                disabled={isLoading}
                placeholder="0"
                className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                  focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Catatan
            </label>
            <textarea
              name="notes"
              rows={2}
              disabled={isLoading}
              placeholder="Catatan tambahan"
              className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Link
              href="/dashboard/employees"
              className="flex-1 py-2.5 px-4 border border-[var(--border)] text-[var(--foreground)] rounded-lg text-sm font-medium hover:bg-[var(--muted)] transition-colors text-center"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 px-4 bg-[#013434] text-white rounded-lg text-sm font-medium hover:bg-[#072122] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan Karyawan"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
