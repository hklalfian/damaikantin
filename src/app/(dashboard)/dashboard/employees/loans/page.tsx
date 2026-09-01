import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency, formatDate } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { Plus } from "lucide-react"

export default async function LoansPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role

  // Crew can view their own loans even without loans.view permission
  const canViewLoans = hasPermission(role, "loans.view")
  const isCrew = role === "CREW"

  if (!canViewLoans && !isCrew) {
    redirect("/dashboard")
  }

  // Crew gets redirected to their workspace
  if (isCrew && !canViewLoans) {
    redirect("/workspace/crew")
  }

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = 20
  const status = typeof params.status === "string" ? params.status : ""

  const where: Record<string, unknown> = {}
  if (status) where.status = status

  const [loans, total] = await Promise.all([
    prisma.employeeLoan.findMany({
      where,
      include: {
        employee: { select: { fullName: true, employeeCode: true } },
        createdBy: { select: { name: true } },
        payments: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.employeeLoan.count({ where }),
  ])

  const totalPages = Math.ceil(total / pageSize)

  const statusColors: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-700",
    APPROVED: "bg-blue-50 text-blue-700",
    ACTIVE: "bg-emerald-50 text-emerald-700",
    PARTIALLY_PAID: "bg-[#eadfc7]/40 text-[#013434]",
    PAID: "bg-[var(--muted)] text-[var(--muted-foreground)]",
    REJECTED: "bg-red-50 text-red-700",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Pinjaman Karyawan</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Kelola pinjaman karyawan</p>
        </div>
        {hasPermission(role, "loans.create") && (
          <a href="/dashboard/employees/loans/new" className="inline-flex items-center gap-2 px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] transition-colors">
            <Plus size={16} />
            Tambah Pinjaman
          </a>
        )}
      </div>

      {/* Filters */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <form className="flex items-center gap-4">
          <select name="status" defaultValue={status} className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]">
            <option value="">Semua Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="ACTIVE">Active</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="PAID">Paid</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <button type="submit" className="px-4 py-1.5 bg-[var(--muted)] text-[var(--foreground)] rounded-md text-sm font-medium hover:bg-[var(--muted)] transition-colors">Filter</button>
        </form>
      </div>

      {/* Table */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--muted)] border-b border-[var(--border)]">
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Karyawan</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Tanggal</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Pokok</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Cicilan/Bulan</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Sisa Balance</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Status</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Pembayaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loans.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[var(--muted-foreground)]">Belum ada data pinjaman.</td>
                </tr>
              ) : (
                loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-[var(--muted)]">
                    <td className="px-4 py-3">
                      <span className="font-medium text-[var(--foreground)]">{loan.employee.fullName}</span>
                      <span className="text-xs text-[var(--muted-foreground)] ml-1">({loan.employee.employeeCode})</span>
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{formatDate(loan.loanDate)}</td>
                    <td className="px-4 py-3 text-right font-medium text-[var(--foreground)]">{formatCurrency(Number(loan.principalAmount))}</td>
                    <td className="px-4 py-3 text-right text-[var(--foreground)]">{formatCurrency(Number(loan.installmentAmount))}</td>
                    <td className="px-4 py-3 text-right font-medium text-amber-600">{formatCurrency(Number(loan.remainingBalance))}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[loan.status] || "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                        {loan.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--muted-foreground)]">{loan.payments.length} pembayaran</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-between">
            <span className="text-sm text-[var(--muted-foreground)]">Halaman {page} dari {totalPages}</span>
          </div>
        )}
      </div>
    </div>
  )
}
