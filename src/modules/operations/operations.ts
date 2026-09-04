/**
 * Kategori biaya pengeluaran operasional (modul Operations).
 * Dipakai bersama oleh halaman /dashboard/operations (daftar pengeluaran)
 * dan form input pengeluaran operasional — pastikan keduanya konsisten.
 */
export const OPERATIONAL_EXPENSE_CATEGORIES = [
  "BBM / Minyak Kendaraan",
  "Tagihan Listrik",
  "Perawatan & Perbaikan",
  "Operasional Lainnya",
] as const

export type OperationalExpenseCategory = (typeof OPERATIONAL_EXPENSE_CATEGORIES)[number]