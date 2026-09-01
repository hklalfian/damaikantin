import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatDateTime } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { Shield } from "lucide-react"

export default async function UsersPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "users.view")) {
    redirect("/dashboard")
  }

  const users = await prisma.user.findMany({
    include: { role: true },
    orderBy: { createdAt: "desc" },
  })

  const statusColors: Record<string, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700",
    DISABLED: "bg-red-50 text-red-700",
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Users</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Kelola pengguna sistem</p>
      </div>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--muted)] border-b border-[var(--border)]">
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Nama</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Email</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Role</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Status</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Login Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-[var(--muted)]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="bg-[var(--muted)] p-1.5 rounded-full">
                        <Shield size={14} className="text-[var(--muted-foreground)]" />
                      </div>
                      <span className="font-medium text-[var(--foreground)]">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[var(--foreground)]">{user.email}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#eadfc7]/40 text-[#013434]">
                      {user.role.name}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[user.status]}`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">
                    {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Belum pernah login"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
