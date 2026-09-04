import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency } from "@/lib/utils"
import { hasPermission, getScopeLevel } from "@/lib/permissions"
import { getBusinessUnits } from "@/lib/queries"
import { getSession } from "@/lib/auth-helpers"
import { Plus, Search } from "lucide-react"
import Link from "next/link"

export default async function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const role = session.user.role
  if (!hasPermission(role, "assets.view")) {
    redirect("/dashboard")
  }

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = 20
  const search = typeof params.search === "string" ? params.search : ""
  const status = typeof params.status === "string" ? params.status : ""
  const businessUnitId = typeof params.businessUnitId === "string" ? params.businessUnitId : ""

  // Scoped users only see assets of their assigned units
  const scopeLevel = getScopeLevel(role)
  const scopedUnitIds =
    scopeLevel !== "global" && session.user.businessUnitIds.length > 0
      ? session.user.businessUnitIds
      : null
  const scopeWhere: Record<string, unknown> = scopedUnitIds
    ? { businessUnitId: { in: scopedUnitIds } }
    : {}

  if (businessUnitId && scopedUnitIds && !scopedUnitIds.includes(businessUnitId)) {
    redirect("/dashboard/assets")
  }

  const where: Record<string, unknown> = { ...scopeWhere }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { assetCode: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ]
  }
  if (status) where.status = status
  if (businessUnitId) where.businessUnitId = businessUnitId

  const [assets, total, businessUnits] = await Promise.all([
    prisma.asset.findMany({
      where,
      include: { businessUnit: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.asset.count({ where }),
    getBusinessUnits(),
  ])

  const totalPages = Math.ceil(total / pageSize)

  const visibleUnits = scopedUnitIds
    ? businessUnits.filter((bu) => scopedUnitIds.includes(bu.id))
    : businessUnits

  const statusColors: Record<string, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700",
    MAINTENANCE: "bg-amber-50 text-amber-700",
    INACTIVE: "bg-[var(--muted)] text-[var(--muted-foreground)]",
    RETIRED: "bg-red-50 text-red-700",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Assets</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Kelola data aset bisnis</p>
        </div>
        {hasPermission(role, "assets.create") && (
          <Link href="/dashboard/assets/new" className="inline-flex items-center gap-2 px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] transition-colors">
            <Plus size={16} />
            Tambah Asset
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <form className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Search size={16} className="text-[var(--muted-foreground)]" />
            <input type="text" name="search" defaultValue={search} placeholder="Cari nama, kode, kategori..." className="flex-1 px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]" />
          </div>
          <select name="businessUnitId" defaultValue={businessUnitId} className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]">
            <option value="">Semua Business Unit</option>
            {visibleUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>{unit.name}</option>
            ))}
          </select>
          <select name="status" defaultValue={status} className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]">
            <option value="">Semua Status</option>
            <option value="ACTIVE">Active</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="INACTIVE">Inactive</option>
            <option value="RETIRED">Retired</option>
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
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Kode</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Nama</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Kategori</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Business Unit</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Kondisi</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Status</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--muted-foreground)]">Nilai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {assets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[var(--muted-foreground)]">Belum ada data aset.</td>
                </tr>
              ) : (
                assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-[var(--muted)]">
                    <td className="px-4 py-3 font-mono text-[var(--foreground)]">{asset.assetCode}</td>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{asset.name}</td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{asset.category}</td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{asset.businessUnit.name}</td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{asset.condition}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[asset.status] || "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                        {asset.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-[var(--foreground)]">{asset.purchaseValue ? formatCurrency(Number(asset.purchaseValue)) : "-"}</td>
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
