import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatDate } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { Plus, Search } from "lucide-react"
import Link from "next/link"
import DeleteEmployeeButton from "@/components/delete-employee-button"

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "employees.view")) {
    redirect("/dashboard")
  }

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = 20
  const search = typeof params.search === "string" ? params.search : ""
  const status = typeof params.status === "string" ? params.status : ""
  const businessUnitId = typeof params.businessUnitId === "string" ? params.businessUnitId : ""

  const where: Record<string, unknown> = {}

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
    prisma.businessUnit.findMany({ orderBy: { name: "asc" } }),
  ])

  const totalPages = Math.ceil(total / pageSize)
  const canDelete = hasPermission(role, "employees.archive")

  const statusColors: Record<string, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700",
    INACTIVE: "bg-slate-100 text-slate-600",
    LEAVE: "bg-amber-50 text-amber-700",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Karyawan</h1>
          <p className="text-sm text-slate-500 mt-1">Kelola data karyawan</p>
        </div>
        {hasPermission(role, "employees.create") && (
          <Link
            href="/dashboard/employees/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            <Plus size={16} />
            Tambah Karyawan
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <form className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Search size={16} className="text-slate-400" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Cari nama, kode, posisi..."
              className="flex-1 px-3 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <select
            name="businessUnitId"
            defaultValue={businessUnitId}
            className="px-3 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Semua Business Unit</option>
            {businessUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>{unit.name}</option>
            ))}
          </select>
          <select
            name="status"
            defaultValue={status}
            className="px-3 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Semua Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="LEAVE">Leave</option>
          </select>
          <button type="submit" className="px-4 py-1.5 bg-slate-100 text-slate-700 rounded-md text-sm font-medium hover:bg-slate-200 transition-colors">
            Filter
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-left font-medium text-slate-600">Kode</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Nama</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Business Unit</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Posisi</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Bergabung</th>
                {canDelete && <th className="px-4 py-3 text-left font-medium text-slate-600">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={canDelete ? 7 : 6} className="px-4 py-12 text-center text-slate-500">
                    Belum ada data karyawan.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-slate-700">{emp.employeeCode}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{emp.fullName}</td>
                    <td className="px-4 py-3 text-slate-700">{emp.businessUnit.name}</td>
                    <td className="px-4 py-3 text-slate-700">{emp.position}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[emp.employmentStatus] || "bg-slate-100 text-slate-600"}`}>
                        {emp.employmentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(emp.joinDate)}</td>
                    {canDelete && (
                      <td className="px-4 py-3">
                        {emp.employmentStatus === "ACTIVE" && (
                          <DeleteEmployeeButton employeeId={emp.id} employeeName={emp.fullName} />
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between">
            <span className="text-sm text-slate-500">Halaman {page} dari {totalPages}</span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={`/dashboard/employees?page=${page - 1}`} className="px-3 py-1 text-sm border border-slate-300 rounded-md hover:bg-slate-50">Sebelumnya</Link>
              )}
              {page < totalPages && (
                <Link href={`/dashboard/employees?page=${page + 1}`} className="px-3 py-1 text-sm border border-slate-300 rounded-md hover:bg-slate-50">Selanjutnya</Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
