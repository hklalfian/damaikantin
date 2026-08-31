"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { useTheme } from "@/lib/theme-context"
import {
  LayoutDashboard,
  Users,
  Wrench,
  ClipboardList,
  Package,
  Activity,
  FileText,
  LogOut,
  Sun,
  Moon,
  ChevronRight,
  Zap,
  Truck,
} from "lucide-react"
import { useState } from "react"

interface WorkspaceSidebarProps {
  user: {
    name: string
    email: string
    role: string
    roleGroup: string
  }
}

function getNavItems(roleGroup: string) {
  switch (roleGroup) {
    case "CREW":
      return [
        { label: "Dashboard", href: "/workspace/crew", icon: <LayoutDashboard size={18} /> },
        { label: "Absensi", href: "/workspace/crew/attendance", icon: <ClipboardList size={18} /> },
        { label: "Lapor Sama Pakwa", href: "/workspace/crew/reports", icon: <FileText size={18} /> },
      ]
    case "RELIABILITY":
      return [
        { label: "Dashboard", href: "/workspace/reliability", icon: <LayoutDashboard size={18} /> },
        { label: "Assets", href: "/workspace/reliability/assets", icon: <Package size={18} /> },
        { label: "Mobility", href: "/workspace/reliability/mobility", icon: <Truck size={18} /> },
        { label: "Electricity", href: "/workspace/reliability/electricity", icon: <Zap size={18} /> },
        { label: "Lapor Sama Pakwa", href: "/workspace/reliability/reports", icon: <FileText size={18} /> },
      ]
    case "FINANCE":
      return [
        { label: "Dashboard", href: "/workspace/finance", icon: <LayoutDashboard size={18} /> },
        { label: "Pemasukan", href: "/workspace/finance/income", icon: <Activity size={18} /> },
        { label: "Pengeluaran", href: "/workspace/finance/expense", icon: <Activity size={18} className="rotate-180" /> },
        { label: "Kas", href: "/workspace/finance/cashflow", icon: <LayoutDashboard size={18} /> },
        { label: "Rekap", href: "/workspace/finance/recap", icon: <LayoutDashboard size={18} /> },
      ]
    case "DEV":
      return [
        { label: "Dashboard", href: "/workspace/dev", icon: <LayoutDashboard size={18} /> },
        { label: "Settings", href: "/workspace/dev/settings", icon: <Wrench size={18} /> },
        { label: "Audit Logs", href: "/workspace/dev/audit", icon: <ClipboardList size={18} /> },
      ]
    default:
      return [
        { label: "Dashboard", href: "/workspace", icon: <LayoutDashboard size={18} /> },
      ]
  }
}

export default function WorkspaceSidebar({ user }: WorkspaceSidebarProps) {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const [openSections] = useState<Record<string, boolean>>({})

  const navItems = getNavItems(user.roleGroup)

  const isActive = (href: string) => pathname === href

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen fixed left-0 top-0">
      {/* Logo */}
      <div className="p-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <span className="text-base font-bold text-white tracking-tight">DK</span>
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
              DAMAI KANTIN
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{user.role} Workspace</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
              ${isActive(item.href)
                ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-medium"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            {item.icon}
            <span className="flex-1">{item.label}</span>
            {isActive(item.href) && <ChevronRight size={14} className="text-indigo-400" />}
          </Link>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
            text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
        </button>

        <div className="flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
              {user.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.role}</p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
