import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatDate, formatCurrency } from "@/lib/utils"
import { hasPermission, getScopeLevel } from "@/lib/permissions"
import { getSession } from "@/lib/auth-helpers"
import { ShoppingBag, Coffee, Truck, Receipt } from "lucide-react"
import OperationalExpenseForm from "@/components/operations/operational-expense-form"
import { OPERATIONAL_EXPENSE_CATEGORIES } from "@/modules/operations/operations"

export const dynamic = "force-dynamic"

export default async function OperationsPage() {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const role = session.user.role
  if (!hasPermission(role, "operations.view")) {
    redirect("/dashboard")
  }

  const units = await prisma.businessUnit.findMany({
    where: { code: { in: ["MARKET", "CAFE_DAPUR"] } },
  })
  const marketUnit = units.find((u) => u.code === "MARKET")
  const cafeUnit = units.find((u) => u.code === "CAFE_DAPUR")

  if (!marketUnit && !cafeUnit) {
    redirect("/dashboard")
  }

  // Scoped users only see units they are assigned to
  const scopeLevel = getScopeLevel(role)
  const scopedUnitIds =
    scopeLevel !== "global" && session.user.businessUnitIds.length > 0
      ? session.user.businessUnitIds
      : null
  const canViewMarket = marketUnit ? (scopedUnitIds ? scopedUnitIds.includes(marketUnit.id) : true) : false
  const canViewCafe = cafeUnit ? (scopedUnitIds ? scopedUnitIds.includes(cafeUnit.id) : true) : false

  if (!canViewMarket && !canViewCafe) {
    redirect("/dashboard")
  }

  // Operational expenses = finance expenses with the operational category set
  const opsWhere = (unitId: string) => ({
    businessUnitId: unitId,
    status: "ACTIVE" as const,
    category: { in: [...OPERATIONAL_EXPENSE_CATEGORIES] },
  })

  const [marketExpenses, cafeExpenses] = await Promise.all([
    marketUnit && canViewMarket
      ? prisma.expense.findMany({
          where: opsWhere(marketUnit.id),
          orderBy: { transactionDate: "desc" },
          take: 10,
          select: { id: true, transactionDate: true, category: true, description: true, vendor: true, amount: true },
        })
      : Promise.resolve([]),
    cafeUnit && canViewCafe
      ? prisma.expense.findMany({
          where: opsWhere(cafeUnit.id),
          orderBy: { transactionDate: "desc" },
          take: 10,
          select: { id: true, transactionDate: true, category: true, description: true, vendor: true, amount: true },
        })
      : Promise.resolve([]),
  ])

  const canCreateExpense = hasPermission(role, "finance.expense.create")

  const statusBadge = (status: string) => {
    const color =
      status === "OPERATIONAL"
        ? "bg-emerald-50 text-emerald-700"
        : status === "WARNING"
          ? "bg-amber-50 text-amber-600"
          : "bg-red-50 text-red-600"
    return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>{status}</span>
  }

  const expenseList = (
    records: { id: string; transactionDate: Date; category: string; description: string | null; vendor: string | null; amount: { toString(): string } }[],
  ) =>
    records.length === 0 ? (
      <p className="text-sm text-[var(--muted-foreground)] py-6 text-center">Belum ada pengeluaran operasional.</p>
    ) : (
      <div className="space-y-2">
        {records.map((expense) => (
          <div key={expense.id} className="flex items-center justify-between gap-3 p-3 bg-[var(--muted)] rounded-lg">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--foreground)]">{formatDate(expense.transactionDate)}</p>
              <p className="text-xs text-[var(--muted-foreground)] truncate">
                {expense.category}
                {expense.description || expense.vendor ? ` — ${expense.description || expense.vendor}` : ""}
              </p>
            </div>
            <span className="text-sm font-semibold text-[var(--foreground)] whitespace-nowrap">{formatCurrency(Number(expense.amount))}</span>
          </div>
        ))}
      </div>
    )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Operations</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Biaya Operasional Damai Kantin</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Market (left) */}
        {marketUnit && canViewMarket && (
          <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-blue-50 text-blue-600">
                  <ShoppingBag size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[var(--foreground)]">Market</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Truck size={14} className="text-[var(--muted-foreground)]" />
                    {statusBadge(marketUnit.status)}
                  </div>
                </div>
              </div>
              <OperationalExpenseForm businessUnitId={marketUnit.id} businessUnitName="Market" canCreate={canCreateExpense} />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <Receipt size={16} className="text-blue-600" />
                <h3 className="text-sm font-semibold text-[var(--foreground)] uppercase tracking-wide">Pengeluaran Operasional Terbaru</h3>
              </div>
              {expenseList(marketExpenses)}
            </div>
          </div>
        )}

        {/* Cafe & Dapur (right) */}
        {cafeUnit && canViewCafe && (
          <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-emerald-50 text-emerald-600">
                  <Coffee size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[var(--foreground)]">Cafe & Dapur</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Truck size={14} className="text-[var(--muted-foreground)]" />
                    {statusBadge(cafeUnit.status)}
                  </div>
                </div>
              </div>
              <OperationalExpenseForm businessUnitId={cafeUnit.id} businessUnitName="Cafe & Dapur" canCreate={canCreateExpense} />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <Receipt size={16} className="text-emerald-600" />
                <h3 className="text-sm font-semibold text-[var(--foreground)] uppercase tracking-wide">Pengeluaran Operasional Terbaru</h3>
              </div>
              {expenseList(cafeExpenses)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}