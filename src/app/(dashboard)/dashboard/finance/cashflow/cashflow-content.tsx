"use client"

import { useState, useEffect, useRef } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  createIncomeSchema,
  type CreateIncomeInput,
  createExpenseSchema,
  type CreateExpenseInput,
} from "@/modules/finance/finance.validation"
import MoneyInput from "@/components/money-input"
import { DateInputWithPicker } from "@/components/date-input"
import { TrendingUp, TrendingDown, Loader2, Plus, X, Clock } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

interface BusinessUnit {
  id: string
  name: string
  code: string
}

interface Transaction {
  id: string
  type: "INCOME" | "EXPENSE"
  amount: number
  category: string
  description: string | null
  paymentMethod: string
  businessUnitName: string
  createdAt: string
}

interface TransactionGroup {
  date: string
  dateLabel: string
  transactions: Transaction[]
  totalIncome: number
  totalExpense: number
}

interface CashflowContentProps {
  selectedDate: string
  initialTransactions: Transaction[]
  businessUnits: BusinessUnit[]
  businessUnitId?: string
}

export default function CashflowContent({
  selectedDate,
  initialTransactions,
  businessUnits,
  businessUnitId,
}: CashflowContentProps) {
  const [activeForm, setActiveForm] = useState<"income" | "expense" | null>(null)
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions)
  const [selectedIncomeBU, setSelectedIncomeBU] = useState("")

  // Business units now come from the server page (cached) instead of a
  // duplicate /api/business-units round-trip on every mount.

  // Fetch transactions for the selected date. The server page has already
  // rendered the transactions matching the initial (date, businessUnitId) and
  // passes them as `initialTransactions` — re-fetching the same data right
  // after mount was a full duplicate query + HTTP round-trip. We only fetch
  // when the filters change afterwards. When a businessUnitId filter is
  // present the server page does not apply it, so the very first fetch is
  // kept in that edge case to stay correct.
  const isInitialRender = useRef(true)
  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false
      if (!businessUnitId) return
    }
    const fetchTransactions = async () => {
      try {
        const res = await fetch(`/api/finance/transactions?date=${selectedDate}${businessUnitId ? `&businessUnitId=${businessUnitId}` : ""}`)
        const data = await res.json()
        if (data.success) {
          setTransactions(data.data || [])
        }
      } catch {
        // Use initial transactions on error
      }
    }
    fetchTransactions()
  }, [selectedDate, businessUnitId])

  // Income form
  const {
    register: registerIncome,
    control: controlIncome,
    handleSubmit: handleSubmitIncome,
    formState: { errors: incomeErrors },
    reset: resetIncome,
    setValue: setValueIncome,
  } = useForm<CreateIncomeInput>({
    resolver: zodResolver(createIncomeSchema),
    defaultValues: {
      transactionDate: selectedDate,
      paymentMethod: "CASH",
      businessUnitId: businessUnitId || "",
    },
  })

  // Expense form
  const {
    register: registerExpense,
    control: controlExpense,
    handleSubmit: handleSubmitExpense,
    formState: { errors: expenseErrors },
    reset: resetExpense,
  } = useForm<CreateExpenseInput>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      transactionDate: selectedDate,
      paymentMethod: "CASH",
      businessUnitId: businessUnitId || "",
    },
  })

  // Income form — dynamic categories based on business unit
  const getIncomeCategories = (buId: string) => {
    const selectedUnit = businessUnits.find((bu) => bu.id === buId)
    const code = selectedUnit?.code || ""

    if (code === "CAFE_DAPUR") {
      return [
        { value: "Penjualan LUNA via Fikram", label: "Penjualan LUNA via Fikram" },
        { value: "Penjualan Malam via Jabar", label: "Penjualan Malam via Jabar" },
      ]
    }

    if (code === "MARKET") {
      return [
        { value: "Sistem Penjualan IPOS via Laura", label: "Sistem Penjualan IPOS via Laura" },
        { value: "Sistem Penjualan IPOS via Ulya", label: "Sistem Penjualan IPOS via Ulya" },
        { value: "Sistem Penjualan Manual", label: "Sistem Penjualan Manual" },
      ]
    }

    // Default categories for other business units (wahana, kolam renang, etc.)
    // are plain sales entries — "Belanja" categories belong on the expense side.
    return [
      { value: "Penjualan", label: "Penjualan" },
      { value: "Lainnya", label: "Lainnya" },
    ]
  }

  // Expense form — always static categories
  const expenseCategories = [
    { value: "Belanja via Ratana", label: "Belanja via Ratana" },
    { value: "Belanja via Mr. Joel", label: "Belanja via Mr. Joel" },
  ]

  const onSubmitIncome = async (data: CreateIncomeInput) => {
    setError("")
    setIsSubmitting(true)
    try {
      const res = await fetch("/api/finance/income", {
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
      resetIncome()
      setActiveForm(null)
      // A full reload refreshes the server-rendered summary cards, the
      // breakdown table and the transaction list in one go — the previous
      // extra /api/finance/transactions fetch right before the reload was a
      // redundant duplicate request.
      window.location.reload()
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsSubmitting(false)
    }
  }

  const onSubmitExpense = async (data: CreateExpenseInput) => {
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
      resetExpense()
      setActiveForm(null)
      window.location.reload()
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsSubmitting(false)
    }
  }

  // Group transactions by date
  const groupedTransactions: TransactionGroup[] = transactions.reduce((groups, txn) => {
    const txnDate = new Date(txn.createdAt).toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    const existing = groups.find((g) => g.date === txnDate)
    if (existing) {
      existing.transactions.push(txn)
      if (txn.type === "INCOME") existing.totalIncome += txn.amount
      else existing.totalExpense += txn.amount
    } else {
      groups.push({
        date: txnDate,
        dateLabel: txnDate,
        transactions: [txn],
        totalIncome: txn.type === "INCOME" ? txn.amount : 0,
        totalExpense: txn.type === "EXPENSE" ? txn.amount : 0,
      })
    }
    return groups
  }, [] as TransactionGroup[])

  return (
    <div className="space-y-6">
      {/* Quick Input Buttons */}
      <div className="flex gap-3">
        <button
          onClick={() => {
            setActiveForm(activeForm === "income" ? null : "income")
            setError("")
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-md text-sm font-medium hover:bg-emerald-700 transition-colors"
        >
          <Plus size={16} />
          <TrendingUp size={16} />
          Tambah Pemasukan
        </button>
        <button
          onClick={() => {
            setActiveForm(activeForm === "expense" ? null : "expense")
            setError("")
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-md text-sm font-medium hover:bg-red-700 transition-colors"
        >
          <Plus size={16} />
          <TrendingDown size={16} />
          Tambah Pengeluaran
        </button>
      </div>

      {/* Quick Input Forms */}
      {activeForm && (
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-[var(--foreground)]">
              {activeForm === "income" ? "Tambah Pemasukan Cepat" : "Tambah Pengeluaran Cepat"}
            </h3>
            <button
              onClick={() => setActiveForm(null)}
              className="p-1 hover:bg-[var(--muted)] rounded-md transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {activeForm === "income" ? (
            <form onSubmit={handleSubmitIncome(onSubmitIncome)} className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Tanggal <span className="text-red-500">*</span>
                  </label>
                  <Controller
                    control={controlIncome}
                    name="transactionDate"
                    render={({ field }) => (
                      <DateInputWithPicker
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        className="w-full px-3 py-2 pr-8 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                      />
                    )}
                  />
                  {incomeErrors.transactionDate && (
                    <p className="text-xs text-red-500 mt-1">{incomeErrors.transactionDate.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Business Unit <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...registerIncome("businessUnitId")}
                    onChange={(e) => {
                      registerIncome("businessUnitId").onChange(e)
                      setSelectedIncomeBU(e.target.value)
                      // A category from the previous unit must not leak into this
                      // unit's entry (e.g. "IPOS via Laura" on a Cafe transaction)
                      setValueIncome("category", "")
                    }}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  >
                    <option value="">Pilih Unit</option>
                    {businessUnits.map((bu) => (
                      <option key={bu.id} value={bu.id}>{bu.name}</option>
                    ))}
                  </select>
                  {incomeErrors.businessUnitId && (
                    <p className="text-xs text-red-500 mt-1">{incomeErrors.businessUnitId.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Kategori <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...registerIncome("category")}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  >
                    <option value="">Pilih Kategori</option>
                    {getIncomeCategories(selectedIncomeBU).map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                  {incomeErrors.category && (
                    <p className="text-xs text-red-500 mt-1">{incomeErrors.category.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Jumlah (Rp) <span className="text-red-500">*</span>
                  </label>
                  <MoneyInput name="amount" control={controlIncome} placeholder="0" className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
                  {incomeErrors.amount && (
                    <p className="text-xs text-red-500 mt-1">{incomeErrors.amount.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Metode Pembayaran <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...registerIncome("paymentMethod")}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  >
                    <option value="CASH">Cash</option>
                    <option value="TRANSFER">Transfer</option>
                    <option value="QRIS">QRIS</option>
                    <option value="OTHER">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Deskripsi
                  </label>
                  <input
                    type="text"
                    {...registerIncome("description")}
                    placeholder="Deskripsi singkat"
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full px-4 py-2 bg-emerald-600 text-white rounded-md text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                    Simpan Pemasukan
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmitExpense(onSubmitExpense)} className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Tanggal <span className="text-red-500">*</span>
                  </label>
                  <Controller
                    control={controlExpense}
                    name="transactionDate"
                    render={({ field }) => (
                      <DateInputWithPicker
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        className="w-full px-3 py-2 pr-8 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                      />
                    )}
                  />
                  {expenseErrors.transactionDate && (
                    <p className="text-xs text-red-500 mt-1">{expenseErrors.transactionDate.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Business Unit <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...registerExpense("businessUnitId")}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  >
                    <option value="">Pilih Unit</option>
                    {businessUnits.map((bu) => (
                      <option key={bu.id} value={bu.id}>{bu.name}</option>
                    ))}
                  </select>
                  {expenseErrors.businessUnitId && (
                    <p className="text-xs text-red-500 mt-1">{expenseErrors.businessUnitId.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Kategori <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...registerExpense("category")}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  >
                    <option value="">Pilih Kategori</option>
                    {expenseCategories.map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                  {expenseErrors.category && (
                    <p className="text-xs text-red-500 mt-1">{expenseErrors.category.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Jumlah (Rp) <span className="text-red-500">*</span>
                  </label>
                  <MoneyInput name="amount" control={controlExpense} placeholder="0" className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
                  {expenseErrors.amount && (
                    <p className="text-xs text-red-500 mt-1">{expenseErrors.amount.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Metode Pembayaran <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...registerExpense("paymentMethod")}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  >
                    <option value="CASH">Cash</option>
                    <option value="TRANSFER">Transfer</option>
                    <option value="QRIS">QRIS</option>
                    <option value="OTHER">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                    Deskripsi
                  </label>
                  <input
                    type="text"
                    {...registerExpense("description")}
                    placeholder="Deskripsi singkat"
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full px-4 py-2 bg-red-600 text-white rounded-md text-sm font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                    Simpan Pengeluaran
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Transaction List */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <h3 className="text-lg font-semibold text-[var(--foreground)] mb-4">
          Daftar Transaksi
        </h3>

        {groupedTransactions.length === 0 ? (
          <div className="text-center py-12 text-[var(--muted-foreground)]">
            <Clock size={48} className="mx-auto mb-4 opacity-50" />
            <p>Belum ada transaksi untuk tanggal ini.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedTransactions.map((group) => (
              <div key={group.date} className="border border-[var(--border)] rounded-lg overflow-hidden">
                {/* Date Header */}
                <div className="bg-[var(--muted)] px-4 py-3 flex items-center justify-between">
                  <h4 className="font-medium text-[var(--foreground)]">{group.dateLabel}</h4>
                  <div className="flex gap-4 text-sm">
                    {group.totalIncome > 0 && (
                      <span className="text-emerald-600">
                        + {formatCurrency(group.totalIncome)}
                      </span>
                    )}
                    {group.totalExpense > 0 && (
                      <span className="text-red-600">
                        - {formatCurrency(group.totalExpense)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Transactions */}
                <div className="divide-y divide-[var(--border)]">
                  {group.transactions.map((txn) => (
                    <div key={txn.id} className="px-4 py-3 flex items-center gap-4 hover:bg-[var(--muted)]">
                      <div className={`p-2 rounded-md ${txn.type === "INCOME" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>
                        {txn.type === "INCOME" ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${txn.type === "INCOME" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                            {txn.type === "INCOME" ? "Pemasukan" : "Pengeluaran"}
                          </span>
                          <span className="text-sm text-[var(--muted-foreground)]">{txn.businessUnitName}</span>
                        </div>
                        <p className="text-sm text-[var(--foreground)] mt-1 truncate">
                          {txn.description || txn.category}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-medium ${txn.type === "INCOME" ? "text-emerald-600" : "text-red-600"}`}>
                          {txn.type === "INCOME" ? "+" : "-"} {formatCurrency(txn.amount)}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {new Date(txn.createdAt).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {" • "}
                          {txn.paymentMethod}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
