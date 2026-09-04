"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createExpenseSchema, type CreateExpenseInput } from "@/modules/finance/finance.validation"
import { OPERATIONAL_EXPENSE_CATEGORIES } from "@/modules/operations/operations"
import MoneyInput from "@/components/money-input"
import { formatWibDate } from "@/lib/wib"
import { Loader2, Plus, X } from "lucide-react"

interface OperationalExpenseFormProps {
  businessUnitId: string
  businessUnitName: string
  canCreate: boolean
}

export default function OperationalExpenseForm({ businessUnitId, businessUnitName, canCreate }: OperationalExpenseFormProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateExpenseInput>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      transactionDate: formatWibDate(new Date()),
      businessUnitId,
      category: "",
      paymentMethod: "CASH",
    },
  })

  if (!canCreate) return null

  const onSubmit = async (data: CreateExpenseInput) => {
    setError("")
    setIsSubmitting(true)
    try {
      const res = await fetch("/api/finance/expense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      const result = await res.json()
      if (!res.ok) {
        setError(result.error || "Gagal menyimpan data")
        setIsSubmitting(false)
        return
      }
      reset({
        transactionDate: formatWibDate(new Date()),
        businessUnitId,
        category: "",
        paymentMethod: "CASH",
      })
      setOpen(false)
      router.refresh()
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("")
          setOpen(true)
        }}
        className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] transition-colors"
      >
        <Plus size={15} />
        Input Pengeluaran Operasional
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-lg bg-[var(--card)] rounded-lg border border-[var(--border)] shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
              <div>
                <h3 className="text-lg font-semibold text-[var(--foreground)]">Input Pengeluaran Operasional</h3>
                <p className="text-sm text-[var(--muted-foreground)]">{businessUnitName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-md text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
              {error && <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Tanggal <span className="text-red-500">*</span></label>
                  <input type="date" {...register("transactionDate")} className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
                  {errors.transactionDate && <p className="text-xs text-red-500 mt-1">{errors.transactionDate.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Kategori <span className="text-red-500">*</span></label>
                  <select {...register("category")} className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]">
                    <option value="">Pilih Kategori</option>
                    {OPERATIONAL_EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  {errors.category && <p className="text-xs text-red-500 mt-1">{errors.category.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Jumlah (Rp) <span className="text-red-500">*</span></label>
                  <MoneyInput name="amount" control={control} placeholder="0" className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
                  {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Metode Pembayaran <span className="text-red-500">*</span></label>
                  <select {...register("paymentMethod")} className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]">
                    <option value="CASH">Cash</option>
                    <option value="TRANSFER">Transfer</option>
                    <option value="QRIS">QRIS</option>
                    <option value="OTHER">Lainnya</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Vendor</label>
                  <input type="text" {...register("vendor")} placeholder="Nama vendor" className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Referensi</label>
                  <input type="text" {...register("reference")} placeholder="No. bukti / nota" className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Deskripsi</label>
                <textarea {...register("description")} rows={2} placeholder="Deskripsi pengeluaran operasional" className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2">
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 border border-[var(--border)] text-[var(--foreground)] rounded-md text-sm font-medium hover:bg-[var(--muted)] transition-colors"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}