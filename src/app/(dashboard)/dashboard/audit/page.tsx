import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatDateTime } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { Shield } from "lucide-react"

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "audit.view")) {
    redirect("/dashboard")
  }

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = 30

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.auditLog.count(),
  ])

  const totalPages = Math.ceil(total / pageSize)

  const actionColors: Record<string, string> = {
    CREATE: "bg-emerald-50 text-emerald-700",
    UPDATE: "bg-blue-50 text-blue-700",
    DELETE: "bg-red-50 text-red-700",
    VOID: "bg-amber-50 text-amber-700",
    LOGIN: "bg-[#eadfc7]/40 text-[#013434]",
    LOGOUT: "bg-[var(--muted)] text-[var(--muted-foreground)]",
    EXPORT: "bg-purple-50 text-purple-700",
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Audit Logs</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Riwayat aktivitas sistem</p>
      </div>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--muted)] border-b border-[var(--border)]">
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Waktu</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">User</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Aksi</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Modul</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Tipe Record</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Record ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[var(--muted-foreground)]">
                    Belum ada audit log.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--muted)]">
                    <td className="px-4 py-3 text-[var(--foreground)] text-xs">{formatDateTime(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-[var(--foreground)]">{log.user.name}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${actionColors[log.action] || "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{log.module}</td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{log.recordType || "-"}</td>
                    <td className="px-4 py-3 text-xs font-mono text-[var(--muted-foreground)]">{log.recordId ? log.recordId.substring(0, 8) + "..." : "-"}</td>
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
                <a href={`/dashboard/audit?page=${page - 1}`} className="px-3 py-1 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--muted)]">Sebelumnya</a>
              )}
              {page < totalPages && (
                <a href={`/dashboard/audit?page=${page + 1}`} className="px-3 py-1 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--muted)]">Selanjutnya</a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
