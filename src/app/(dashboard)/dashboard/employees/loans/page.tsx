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
  if (!hasPermission(role, "loans.view")) {
    redirect("/dashboard")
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
    PARTIALLY_PAID: "bg-indigo-50 text-indigo-700",
    PAID: "bg-slate-100 text-slate-600",
    REJECTED: "bg-red-50 text-red-700",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pinjaman Karyawan</h1>
          <p className="text-sm text-slate-500 mt-1">Kelola pinjaman karyawan</p>
        </div>
        {hasPermission(role, "loans.create") && (
          <a href="/dashboard/employees/loans/new" className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors">
            <Plus size={16} />
            Tambah Pinjaman
          </a>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <form className="flex items-center gap-4">
          <select name="status" defaultValue={status} className="px-3 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
            <option value="">Semua Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="ACTIVE">Active</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="PAID">Paid</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <button type="submit" className="px-4 py-1.5 bg-slate-100 text-slate-700 rounded-md text-sm font-medium hover:bg-slate-200 transition-colors">Filter</button>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-left font-medium text-slate-600">Karyawan</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Tanggal</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Pokok</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Cicilan/Bulan</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Sisa Balance</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Pembayaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loans.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">Belum ada data pinjaman.</td>
                </tr>
              ) : (
                loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-900">{loan.employee.fullName}</span>
                      <span className="text-xs text-slate-500 ml-1">({loan.employee.employeeCode})</span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{formatDate(loan.loanDate)}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">{formatCurrency(Number(loan.principalAmount))}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(Number(loan.installmentAmount))}</td>
                    <td className="px-4 py-3 text-right font-medium text-amber-600">{formatCurrency(Number(loan.remainingBalance))}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[loan.status] || "bg-slate-100 text-slate-600"}`}>
                        {loan.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{loan.payments.length} pembayaran</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between">
            <span className="text-sm text-slate-500">Halaman {page} dari {totalPages}</span>
          </div>
        )}
      </div>
    </div>
  )
}
