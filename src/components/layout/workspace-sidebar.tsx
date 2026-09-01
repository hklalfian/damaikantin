"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { useTheme } from "@/lib/theme-context"
import { useSidebar } from "@/lib/sidebar-context"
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
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react"
import Image from "next/image"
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
  const { collapsed, toggle: toggleSidebar } = useSidebar()
  const [openSections] = useState<Record<string, boolean>>({})

  const navItems = getNavItems(user.roleGroup)

  const isActive = (href: string) => pathname === href

  return (
    <aside className={`${
      collapsed ? "w-16" : "w-64"
    } bg-[var(--sidebar)] border-r border-[var(--sidebar-border)] flex flex-col h-screen fixed left-0 top-0 transition-all duration-300 z-20`}>
      {/* Logo + Collapse Button */}
      <div className="p-4 border-b border-[var(--sidebar-border)] flex items-center justify-between">
        <div className="flex items-center gap-3 overflow-hidden">
          <Image
            src="/logo.svg"
            alt="DK"
            width={32}
            height={32}
            className="rounded-lg flex-shrink-0 brightness-0 invert"
          />
          {!collapsed && (
            <div className="overflow-hidden">
              <h1
                className="text-sm font-bold text-[var(--sidebar-foreground)] tracking-tight whitespace-nowrap"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
              >
                DAMAI KANTIN
              </h1>
              <p className="text-[11px] text-[var(--sidebar-foreground)]/60 whitespace-nowrap">
                {user.role} Workspace
              </p>
            </div>
          )}
        </div>
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg text-[var(--sidebar-foreground)]/60 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)] transition-colors flex-shrink-0"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            title={collapsed ? item.label : undefined}
            className={`flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
              ${isActive(item.href)
                ? "bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-medium"
                : "text-[var(--sidebar-foreground)]/70 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)]"
              }
              ${collapsed ? "justify-center" : ""}`}
          >
            <span className="flex-shrink-0">{item.icon}</span>
            {!collapsed && (
              <>
                <span className="flex-1">{item.label}</span>
                {isActive(item.href) && <ChevronRight size={14} className="text-[var(--sidebar-foreground)]/40" />}
              </>
            )}
          </Link>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="p-2 border-t border-[var(--sidebar-border)] space-y-2">
        {/* Dark Mode Toggle */}
        <button
          onClick={toggleTheme}
          title={collapsed ? (theme === "dark" ? "Light Mode" : "Dark Mode") : undefined}
          className={`${
            collapsed ? "justify-center" : ""
          } w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
            text-[var(--sidebar-foreground)]/70 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)]`}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          {!collapsed && <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
        </button>

        {/* User Info */}
        {collapsed ? (
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Logout"
            className="w-full flex items-center justify-center px-2 py-2 bg-[var(--sidebar-accent)]/50 rounded-lg
              text-[var(--sidebar-foreground)]/60 hover:text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)] transition-colors"
          >
            <LogOut size={16} />
          </button>
        ) : (
          <div className="flex items-center justify-between px-3 py-2 bg-[var(--sidebar-accent)]/50 rounded-lg">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--sidebar-foreground)] truncate">
                {user.name}
              </p>
              <p className="text-xs text-[var(--sidebar-foreground)]/60 truncate">{user.role}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="p-2 text-[var(--sidebar-foreground)]/60 hover:text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)] rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
