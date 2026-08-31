import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatDate } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { Plus, Search } from "lucide-react"

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "attendance.view")) {
    redirect("/dashboard")
  }

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = 20
  const employeeId = typeof params.employeeId === "string" ? params.employeeId : ""
  const status = typeof params.status === "string" ? params.status : ""

  const where: Record<string, unknown> = {}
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
    prisma.employee.findMany({ where: { employmentStatus: "ACTIVE" }, orderBy: { fullName: "asc" } }),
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
          <h1 className="text-2xl font-bold text-slate-900">Absensi Karyawan</h1>
          <p className="text-sm text-slate-500 mt-1">Kelola data absensi harian</p>
        </div>
        {hasPermission(role, "attendance.create") && (
          <a
            href="/dashboard/employees/attendance/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            <Plus size={16} />
            Tambah Absensi
          </a>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <form className="flex items-center gap-4 flex-wrap">
          <select name="employeeId" defaultValue={employeeId} className="px-3 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
            <option value="">Semua Karyawan</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.employeeCode} - {emp.fullName}</option>
            ))}
          </select>
          <select name="status" defaultValue={status} className="px-3 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
            <option value="">Semua Status</option>
            {Object.entries(statusLabels).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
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
                <th className="px-4 py-3 text-left font-medium text-slate-600">Tanggal</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Karyawan</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Clock In</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Clock Out</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    Belum ada data absensi.
                  </td>
                </tr>
              ) : (
                attendance.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-900">{formatDate(record.attendanceDate)}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-900">{record.employee.fullName}</span>
                      <span className="text-xs text-slate-500 ml-1">({record.employee.employeeCode})</span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{record.clockIn ? new Date(record.clockIn).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "-"}</td>
                    <td className="px-4 py-3 text-slate-700">{record.clockOut ? new Date(record.clockOut).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[record.status] || "bg-slate-100 text-slate-600"}`}>
                        {statusLabels[record.status] || record.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-[150px] truncate">{record.notes || "-"}</td>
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
              {page > 1 && <a href={`/dashboard/employees/attendance?page=${page - 1}`} className="px-3 py-1 text-sm border border-slate-300 rounded-md hover:bg-slate-50">Sebelumnya</a>}
              {page < totalPages && <a href={`/dashboard/employees/attendance?page=${page + 1}`} className="px-3 py-1 text-sm border border-slate-300 rounded-md hover:bg-slate-50">Selanjutnya</a>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
