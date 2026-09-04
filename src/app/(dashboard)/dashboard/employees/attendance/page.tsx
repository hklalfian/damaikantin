import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatDate } from "@/lib/utils"
import { hasPermission, getScopeLevel } from "@/lib/permissions"
import { getSession } from "@/lib/auth-helpers"
import { formatWibTime } from "@/lib/wib"
import { Plus } from "lucide-react"
import Link from "next/link"

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const role = session.user.role
  if (!hasPermission(role, "attendance.view")) {
    redirect("/dashboard")
  }

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = 20
  const employeeId = typeof params.employeeId === "string" ? params.employeeId : ""
  const status = typeof params.status === "string" ? params.status : ""

  // Scoped users only see attendance of their assigned units
  const scopeLevel = getScopeLevel(role)
  const scopedUnitIds =
    scopeLevel !== "global" && session.user.businessUnitIds.length > 0
      ? session.user.businessUnitIds
      : null
  const unitWhere: Record<string, unknown> = scopedUnitIds
    ? { businessUnitId: { in: scopedUnitIds } }
    : {}
  const employeeWhere: Record<string, unknown> = { employmentStatus: "ACTIVE", ...unitWhere }

  const where: Record<string, unknown> = {}
  // Attendance rows are filtered through the employee relation
  if (scopedUnitIds) where.employee = { businessUnitId: { in: scopedUnitIds } }
  if (employeeId) where.employeeId = employeeId
  if (status) where.status = status

  const [attendance, total, employees] = await Promise.all([
    prisma.attendance.findMany({
      where,
      include: { employee: { select: { fullName: true, employeeCode: true } } },
      orderBy: { attendanceDate: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.attendance.count({ where }),
    prisma.employee.findMany({ where: employeeWhere, orderBy: { fullName: "asc" } }),
  ])

  const totalPages = Math.ceil(total / pageSize)

  const statusColors: Record<string, string> = {
    PRESENT: "bg-emerald-50 text-emerald-700",
    LATE: "bg-amber-50 text-amber-700",
    ABSENT: "bg-red-50 text-red-700",
    LEAVE: "bg-blue-50 text-blue-700",
    SICK: "bg-purple-50 text-purple-700",
  }

  const statusLabels: Record<string, string> = {
    PRESENT: "Hadir",
    LATE: "Terlambat",
    ABSENT: "Tidak Hadir",
    LEAVE: "Cuti",
    SICK: "Sakit",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Absensi Karyawan</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Kelola data absensi harian</p>
        </div>
        {hasPermission(role, "attendance.create") && (
          <Link
            href="/dashboard/employees/attendance/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] transition-colors"
          >
            <Plus size={16} />
            Tambah Absensi
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <form className="flex items-center gap-4 flex-wrap">
          <select name="employeeId" defaultValue={employeeId} className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]">
            <option value="">Semua Karyawan</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.employeeCode} - {emp.fullName}</option>
            ))}
          </select>
          <select name="status" defaultValue={status} className="px-3 py-1.5 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]">
            <option value="">Semua Status</option>
            {Object.entries(statusLabels).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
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
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Tanggal</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Karyawan</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Clock In</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Clock Out</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Status</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[var(--muted-foreground)]">
                    Belum ada data absensi.
                  </td>
                </tr>
              ) : (
                attendance.map((record) => (
                  <tr key={record.id} className="hover:bg-[var(--muted)]">
                    <td className="px-4 py-3 text-[var(--foreground)]">{formatDate(record.attendanceDate)}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-[var(--foreground)]">{record.employee.fullName}</span>
                      <span className="text-xs text-[var(--muted-foreground)] ml-1">({record.employee.employeeCode})</span>
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{record.clockIn ? `${formatWibTime(record.clockIn)} WIB` : "-"}</td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{record.clockOut ? `${formatWibTime(record.clockOut)} WIB` : "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[record.status] || "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                        {statusLabels[record.status] || record.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--muted-foreground)] max-w-[150px] truncate">{record.notes || "-"}</td>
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
              {page > 1 && <Link href={`/dashboard/employees/attendance?page=${page - 1}`} className="px-3 py-1 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--muted)]">Sebelumnya</Link>}
              {page < totalPages && <Link href={`/dashboard/employees/attendance?page=${page + 1}`} className="px-3 py-1 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--muted)]">Selanjutnya</Link>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
