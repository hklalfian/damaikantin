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
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Pengaturan sistem</p>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <SettingsIcon size={20} className="text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Informasi Sistem</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <span className="text-sm text-slate-700">Nama Aplikasi</span>
            <span className="text-sm font-medium text-slate-900">DAMAI KANTIN</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <span className="text-sm text-slate-700">Versi</span>
            <span className="text-sm font-medium text-slate-900">1.0.0 MVP</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <span className="text-sm text-slate-700">Role Aktif</span>
            <span className="inline-flex items-center gap-1.5">
              <Shield size={14} className="text-indigo-600" />
              <span className="text-sm font-medium text-slate-900">{role}</span>
            </span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <span className="text-sm text-slate-700">Environment</span>
            <span className="text-sm font-medium text-slate-900">
              {process.env.NODE_ENV === "production" ? "Production" : "Development"}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
