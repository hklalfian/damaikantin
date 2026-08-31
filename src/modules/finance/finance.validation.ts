import { z } from "zod"

export const createIncomeSchema = z.object({
  transactionDate: z.string().min(1, "Tanggal wajib diisi"),
  businessUnitId: z.string().uuid("Business unit wajib dipilih"),
  category: z.string().min(1, "Kategori wajib diisi"),
  description: z.string().optional(),
  amount: z.number().positive("Jumlah harus lebih dari 0"),
  paymentMethod: z.enum(["CASH", "TRANSFER", "QRIS", "OTHER"], {
    message: "Metode pembayaran wajib dipilih",
  }),
  reference: z.string().optional(),
})

export const createExpenseSchema = z.object({
  transactionDate: z.string().min(1, "Tanggal wajib diisi"),
  businessUnitId: z.string().uuid("Business unit wajib dipilih"),
  category: z.string().min(1, "Kategori wajib diisi"),
  description: z.string().optional(),
  amount: z.number().positive("Jumlah harus lebih dari 0"),
  paymentMethod: z.enum(["CASH", "TRANSFER", "QRIS", "OTHER"], {
    message: "Metode pembayaran wajib dipilih",
  }),
  vendor: z.string().optional(),
  reference: z.string().optional(),
})

export const financeFilterSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  businessUnitId: z.string().uuid().optional().or(z.literal("")),
  category: z.string().optional(),
  paymentMethod: z.string().optional(),
  search: z.string().optional(),
})

export type CreateIncomeInput = z.infer<typeof createIncomeSchema>
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>
export type FinanceFilterInput = z.infer<typeof financeFilterSchema>
