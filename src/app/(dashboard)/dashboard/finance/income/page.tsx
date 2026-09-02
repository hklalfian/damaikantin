import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency, formatDate } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { getBusinessUnits } from "@/lib/queries"
import { Plus, Search, Filter } from "lucide-react"
import Link from "next/link"

export default async function IncomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "finance.income.view")) {
    redirect("/dashboard")
  }

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = 20
  const search = typeof params.search === "string" ? params.search : ""
  const businessUnitId = typeof params.businessUnitId === "string" ? params.businessUnitId : ""

  const where: Record<string, unknown> = { status: "ACTIVE" }

  if (search) {
    where.OR = [
      { description: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
      { reference: { contains: search, mode: "insensitive" } },
    ]
  }

  if (businessUnitId) {
    where.businessUnitId = businessUnitId
  }

  const [income, total, businessUnits] = await Promise.all([
    prisma.income.findMany({
      where,
      include: { businessUnit: true, createdBy: { select: { name: true } } },
      orderBy: { transactionDate: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.income.count({ where }),
    getBusinessUnits(),
  ])

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Pemasukan</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Kelola data pemasukan bisnis
          </p>
        </div>
        {hasPermission(role, "finance.income.create") && (
          <Link
            href="/dashboard/finance/income/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] transition-colors"
          >
            <Plus size={16} />
            Tambah Pemasukan
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <form className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Search size={16} className="text-[var(--muted-foreground)]" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Cari deskripsi, kategori, referensi..."
              className="flex-1 px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
            />
          </div>
          <select
            name="businessUnitId"
            defaultValue={businessUnitId}
            className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
          >
            <option value="">Semua Business Unit</option>
            {businessUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-1.5 bg-[var(--muted)] text-[var(--foreground)] rounded-md text-sm font-medium hover:bg-[var(--muted)] transition-colors"
          >
            <Filter size={16} className="inline mr-1" />
            Filter
          </button>
        </form>
      </div>

      {/* Summary */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-[var(--muted-foreground)]">
            Total: {formatCurrency(income.reduce((sum, i) => sum + Number(i.amount), 0))}
          </span>
          <span className="text-sm text-[var(--muted-foreground)]">{total} catatan</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--muted)] border-b border-[var(--border)]">
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Tanggal</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Business Unit</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Kategori</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Deskripsi</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Metode</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Jumlah</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {income.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[var(--muted-foreground)]">
                    Belum ada data pemasukan.
                  </td>
                </tr>
              ) : (
                income.map((record) => (
                  <tr key={record.id} className="hover:bg-[var(--muted)]">
                    <td className="px-4 py-3 text-[var(--foreground)]">
                      {formatDate(record.transactionDate)}
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">
                      {record.businessUnit.name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        {record.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)] max-w-[200px] truncate">
                      {record.description || "-"}
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{record.paymentMethod}</td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-600">
                      {formatCurrency(Number(record.amount))}
                    </td>
                    <td className="px-4 py-3 text-[var(--muted-foreground)]">{record.createdBy.name}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-between">
            <span className="text-sm text-[var(--muted-foreground)]">
              Halaman {page} dari {totalPages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link
                  href={`/dashboard/finance/income?page=${page - 1}${search ? `&search=${search}` : ""}${businessUnitId ? `&businessUnitId=${businessUnitId}` : ""}`}
                  className="px-3 py-1 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--muted)]"
                >
                  Sebelumnya
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={`/dashboard/finance/income?page=${page + 1}${search ? `&search=${search}` : ""}${businessUnitId ? `&businessUnitId=${businessUnitId}` : ""}`}
                  className="px-3 py-1 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--muted)]"
                >
                  Selanjutnya
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
