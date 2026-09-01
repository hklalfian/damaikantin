import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { hasPermission } from "@/lib/permissions"
import { Settings as SettingsIcon, Shield } from "lucide-react"

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "settings.view")) {
    redirect("/dashboard")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Settings</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Pengaturan sistem</p>
      </div>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <div className="flex items-center gap-3 mb-6">
          <SettingsIcon size={20} className="text-[var(--muted-foreground)]" />
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Informasi Sistem</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-[var(--border)]">
            <span className="text-sm text-[var(--foreground)]">Nama Aplikasi</span>
            <span className="text-sm font-medium text-[var(--foreground)]">DAMAI KANTIN</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-[var(--border)]">
            <span className="text-sm text-[var(--foreground)]">Versi</span>
            <span className="text-sm font-medium text-[var(--foreground)]">1.0.0 MVP</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-[var(--border)]">
            <span className="text-sm text-[var(--foreground)]">Role Aktif</span>
            <span className="inline-flex items-center gap-1.5">
              <Shield size={14} className="text-[#013434]" />
              <span className="text-sm font-medium text-[var(--foreground)]">{role}</span>
            </span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-[var(--border)]">
            <span className="text-sm text-[var(--foreground)]">Environment</span>
            <span className="text-sm font-medium text-[var(--foreground)]">
              {process.env.NODE_ENV === "production" ? "Production" : "Development"}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
