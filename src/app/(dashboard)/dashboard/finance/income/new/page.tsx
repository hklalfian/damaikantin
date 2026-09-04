"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useForm, Controller } from "react-hook-form"
import CurrencyInput from "@/components/ui/currency-input"
import { zodResolver } from "@hookform/resolvers/zod"
import { createIncomeSchema, type CreateIncomeInput } from "@/modules/finance/finance.validation"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"

interface BusinessUnit {
  id: string
  name: string
  code: string
}

export default function NewIncomePage() {
  const router = useRouter()
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([])

  useEffect(() => {
    fetch("/api/business-units")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setBusinessUnits(data.data || [])
      })
      .catch(() => {})
  }, [])

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CreateIncomeInput>({
    resolver: zodResolver(createIncomeSchema),
    defaultValues: {
      paymentMethod: "CASH",
    },
  })

  const onSubmit = async (data: CreateIncomeInput) => {
    setError("")
    setIsSubmitting(true)

    try {
      const response = await fetch("/api/finance/income", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        setError(result.error || "Gagal menyimpan data")
        setIsSubmitting(false)
        return
      }

      router.push("/dashboard/finance/income")
      router.refresh()
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link
          href="/dashboard/finance/income"
          className="inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] mb-4"
        >
          <ArrowLeft size={14} />
          Kembali
        </Link>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Tambah Pemasukan</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Catat pemasukan baru</p>
      </div>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        {error && (
          <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                Tanggal <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                {...register("transactionDate")}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
              />
              {errors.transactionDate && (
                <p className="text-xs text-red-500 mt-1">{errors.transactionDate.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                Business Unit <span className="text-red-500">*</span>
              </label>
              <select
                {...register("businessUnitId")}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
              >
                <option value="">Pilih Business Unit</option>
                {businessUnits.map((bu) => (
                  <option key={bu.id} value={bu.id}>{bu.name}</option>
                ))}
              </select>
              {errors.businessUnitId && (
                <p className="text-xs text-red-500 mt-1">{errors.businessUnitId.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                Kategori <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                {...register("category")}
                placeholder="Contoh: Penjualan, Service"
                className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
              />
              {errors.category && (
                <p className="text-xs text-red-500 mt-1">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                Jumlah (Rp) <span className="text-red-500">*</span>
              </label>
              <Controller
                name="amount"
                control={control}
                render={({ field: { onChange, value } }) => (
                  <CurrencyInput
                    value={value}
                    onChange={onChange}
                    placeholder="0"
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  />
                )}
              />
              {errors.amount && (
                <p className="text-xs text-red-500 mt-1">{errors.amount.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                Metode Pembayaran <span className="text-red-500">*</span>
              </label>
              <select
                {...register("paymentMethod")}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
              >
                <option value="CASH">Cash</option>
                <option value="TRANSFER">Transfer</option>
                <option value="QRIS">QRIS</option>
                <option value="OTHER">Lainnya</option>
              </select>
              {errors.paymentMethod && (
                <p className="text-xs text-red-500 mt-1">{errors.paymentMethod.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                Referensi
              </label>
              <input
                type="text"
                {...register("reference")}
                placeholder="Nomor referensi"
                className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
              Deskripsi
            </label>
            <textarea
              {...register("description")}
              rows={3}
              placeholder="Deskripsi pemasukan"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {isSubmitting && <Loader2 size={14} className="animate-spin" />}
              Simpan
            </button>
            <Link
              href="/dashboard/finance/income"
              className="px-4 py-2 border border-[var(--border)] text-[var(--foreground)] rounded-md text-sm font-medium hover:bg-[var(--muted)] transition-colors"
            >
              Batal
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
