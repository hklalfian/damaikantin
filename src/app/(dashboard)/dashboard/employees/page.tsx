import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatDate } from "@/lib/utils"
import { hasPermission, getScopeLevel } from "@/lib/permissions"
import { getSession } from "@/lib/auth-helpers"
import { Plus, Search, Eye } from "lucide-react"
import Link from "next/link"
import DeleteEmployeeButton from "@/components/delete-employee-button"
import { getBusinessUnits } from "@/lib/queries"
import RegisterEmployeeAccountButton from "@/components/register-employee-account"

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const role = session.user.role
  if (!hasPermission(role, "employees.view")) {
    redirect("/dashboard")
  }

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = 20
  const search = typeof params.search === "string" ? params.search : ""
  const status = typeof params.status === "string" ? params.status : ""
  const businessUnitId = typeof params.businessUnitId === "string" ? params.businessUnitId : ""

  // Scoped users only see employees of their assigned business units
  const scopeLevel = getScopeLevel(role)
  const scopedUnitIds =
    scopeLevel !== "global" && session.user.businessUnitIds.length > 0
      ? session.user.businessUnitIds
      : null
  const scopeWhere: Record<string, unknown> = scopedUnitIds
    ? { businessUnitId: { in: scopedUnitIds } }
    : {}

  // A scoped user must not be able to filter the list into another unit
  if (businessUnitId && scopedUnitIds && !scopedUnitIds.includes(businessUnitId)) {
    redirect("/dashboard/employees")
  }

  const where: Record<string, unknown> = { ...scopeWhere }

  if (search) {
    where.OR = [
      { fullName: { contains: search, mode: "insensitive" } },
      { employeeCode: { contains: search, mode: "insensitive" } },
      { position: { contains: search, mode: "insensitive" } },
    ]
  }

  if (status) {
    where.employmentStatus = status
  }

  if (businessUnitId) {
    where.businessUnitId = businessUnitId
  }

  const [employees, total, businessUnits] = await Promise.all([
    prisma.employee.findMany({
      where,
      include: { businessUnit: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.employee.count({ where }),
    getBusinessUnits(),
  ])

  const visibleUnits = scopedUnitIds
    ? businessUnits.filter((bu) => scopedUnitIds.includes(bu.id))
    : businessUnits

  const totalPages = Math.ceil(total / pageSize)
  const canDelete = hasPermission(role, "employees.archive")
  const canRegisterAccount = hasPermission(role, "users.create")

  const statusColors: Record<string, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700",
    INACTIVE: "bg-[var(--muted)] text-[var(--muted-foreground)]",
    LEAVE: "bg-amber-50 text-amber-700",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Data Karyawan</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Kelola data karyawan</p>
        </div>
        {hasPermission(role, "employees.create") && (
          <Link
            href="/dashboard/employees/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] transition-colors"
          >
            <Plus size={16} />
            Tambah Karyawan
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
              placeholder="Cari nama, kode, posisi..."
              className="flex-1 px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
            />
          </div>
          <select
            name="businessUnitId"
            defaultValue={businessUnitId}
            className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
          >
            <option value="">Semua Business Unit</option>
            {visibleUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>{unit.name}</option>
            ))}
          </select>
          <select
            name="status"
            defaultValue={status}
            className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
          >
            <option value="">Semua Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="LEAVE">Leave</option>
          </select>
          <button type="submit" className="px-4 py-1.5 bg-[var(--muted)] text-[var(--foreground)] rounded-md text-sm font-medium hover:bg-[var(--muted)] transition-colors">
            Filter
          </button>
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
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Business Unit</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Posisi</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Status</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Bergabung</th>
                {(canDelete || canRegisterAccount) && <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={canDelete || canRegisterAccount ? 7 : 6} className="px-4 py-12 text-center text-[var(--muted-foreground)]">
                    Belum ada data karyawan.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[var(--muted)]">
                    <td className="px-4 py-3 font-mono text-[var(--foreground)]">{emp.employeeCode}</td>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                      <Link href={`/dashboard/employees/${emp.id}`} className="hover:text-[#013434] hover:underline">
                        {emp.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{emp.businessUnit.name}</td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{emp.position}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[emp.employmentStatus] || "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                        {emp.employmentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--muted-foreground)]">{formatDate(emp.joinDate)}</td>
                    {(canDelete || canRegisterAccount) && (
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/employees/${emp.id}`}
                            title="Detail"
                            className="p-1.5 text-[var(--muted-foreground)] hover:text-[#013434] hover:bg-[var(--muted)] rounded-md transition-colors"
                          >
                            <Eye size={16} />
                          </Link>
                          {canRegisterAccount && emp.employmentStatus === "ACTIVE" && (
                            <RegisterEmployeeAccountButton
                              employeeId={emp.id}
                              employeeName={emp.fullName}
                              employeeCode={emp.employeeCode}
                            />
                          )}
                          {canDelete && emp.employmentStatus === "ACTIVE" && (
                            <DeleteEmployeeButton employeeId={emp.id} employeeName={emp.fullName} />
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-between">
            <span className="text-sm text-[var(--muted-foreground)]">Halaman {page} dari {totalPages}</span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={`/dashboard/employees?page=${page - 1}`} className="px-3 py-1 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--muted)]">Sebelumnya</Link>
              )}
              {page < totalPages && (
                <Link href={`/dashboard/employees?page=${page + 1}`} className="px-3 py-1 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--muted)]">Selanjutnya</Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
