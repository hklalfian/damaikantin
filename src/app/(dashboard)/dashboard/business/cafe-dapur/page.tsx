import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency, formatDate } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { TrendingUp, TrendingDown, Users, Package } from "lucide-react"

export default async function CafeDapurPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "business.view")) {
    redirect("/dashboard")
  }

  const unit = await prisma.businessUnit.findUnique({ where: { code: "CAFE_DAPUR" } })
  if (!unit) redirect("/dashboard")

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const [incomeResult, expenseResult, employeeCount, assetCount] = await Promise.all([
    prisma.income.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { businessUnitId: unit.id, status: "ACTIVE", transactionDate: { gte: startOfMonth } },
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { businessUnitId: unit.id, status: "ACTIVE", transactionDate: { gte: startOfMonth } },
    }),
    prisma.employee.count({ where: { businessUnitId: unit.id, employmentStatus: "ACTIVE" } }),
    prisma.asset.count({ where: { businessUnitId: unit.id, status: "ACTIVE" } }),
  ])

  const totalIncome = Number(incomeResult._sum.amount || 0)
  const totalExpense = Number(expenseResult._sum.amount || 0)
  const net = totalIncome - totalExpense

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Cafe & Dapur</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Dashboard bisnis Cafe & Dapur</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Pemasukan</span>
            <div className="bg-emerald-50 text-emerald-600 p-2 rounded-md"><TrendingUp size={18} /></div>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Pengeluaran</span>
            <div className="bg-red-50 text-red-600 p-2 rounded-md"><TrendingDown size={18} /></div>
          </div>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(totalExpense)}</p>
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Karyawan</span>
            <div className="bg-blue-50 text-blue-600 p-2 rounded-md"><Users size={18} /></div>
          </div>
          <p className="text-2xl font-bold text-blue-600">{employeeCount}</p>
        </div>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Asset</span>
            <div className="bg-purple-50 text-purple-600 p-2 rounded-md"><Package size={18} /></div>
          </div>
          <p className="text-2xl font-bold text-purple-600">{assetCount}</p>
        </div>
      </div>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-[var(--muted-foreground)]">Net Cash Flow Bulan Ini</span>
          <span className={`text-2xl font-bold ${net >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCurrency(net)}</span>
        </div>
      </div>
    </div>
  )
}
