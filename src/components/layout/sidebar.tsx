"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { useTheme } from "@/lib/theme-context"
import { useSidebar } from "@/lib/sidebar-context"
import {
  LayoutDashboard,
  Coffee,
  ShoppingBag,
  Wind,
  Car,
  Droplets,
  DollarSign,
  TrendingUp,
  Wallet,
  BarChart3,
  Users,
  UserCheck,
  CreditCard,
  Package,
  Truck,
  Zap,
  FileText,
  Shield,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
  Building2,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Target,
  CircleDot,
  Radio,
} from "lucide-react"
import Image from "next/image"
import { useState } from "react"
import { hasPermission, type Permission } from "@/lib/permissions"

interface NavItem {
  label: string
  href?: string
  icon: React.ReactNode
  children?: NavItem[]
  permission?: string
}

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard size={18} />, permission: "dashboard.view" },
  {
    label: "Business",
    icon: <Building2 size={18} />,
    permission: "business.view",
    children: [
      { label: "Cafe & Dapur", href: "/dashboard/business/cafe-dapur", icon: <Coffee size={18} /> },
      { label: "Market", href: "/dashboard/business/market", icon: <ShoppingBag size={18} /> },
      { label: "Flying Fox", href: "/dashboard/business/flying-fox", icon: <Wind size={18} /> },
      { label: "ATV Trail & Scooter", href: "/dashboard/business/atv-scooter-trail", icon: <Car size={18} /> },
      { label: "Kolam Renang", href: "/dashboard/business/kolam-renang", icon: <Droplets size={18} /> },
      { label: "Archery", href: "/dashboard/business/archery", icon: <Target size={18} /> },
      { label: "Mini Golf", href: "/dashboard/business/mini-golf", icon: <CircleDot size={18} /> },
      { label: "Radio Control", href: "/dashboard/business/radio-control", icon: <Radio size={18} /> },
    ],
  },
  {
    label: "Finance",
    icon: <DollarSign size={18} />,
    permission: "finance.income.view",
    children: [
      { label: "Pemasukan", href: "/dashboard/finance/income", icon: <TrendingUp size={18} /> },
      { label: "Pengeluaran", href: "/dashboard/finance/expense", icon: <TrendingUp size={18} className="rotate-180" /> },
      { label: "Kas", href: "/dashboard/finance/cashflow", icon: <Wallet size={18} /> },
      { label: "Rekap", href: "/dashboard/finance/recap", icon: <BarChart3 size={18} /> },
    ],
  },
  {
    label: "Employees",
    icon: <Users size={18} />,
    permission: "employees.view",
    children: [
      { label: "Data Karyawan", href: "/dashboard/employees", icon: <Users size={18} /> },
      { label: "Absensi", href: "/dashboard/employees/attendance", icon: <UserCheck size={18} /> },
      { label: "Pinjaman", href: "/dashboard/employees/loans", icon: <CreditCard size={18} /> },
    ],
  },
  { label: "Assets", href: "/dashboard/assets", icon: <Package size={18} />, permission: "assets.view" },
  {
    label: "Operations",
    icon: <Truck size={18} />,
    permission: "operations.view",
    children: [
      { label: "Market", href: "/dashboard/operations/market", icon: <ShoppingBag size={18} /> },
      { label: "Cafe", href: "/dashboard/operations/cafe", icon: <Coffee size={18} /> },
    ],
  },
  { label: "Reports", href: "/dashboard/reports", icon: <FileText size={18} />, permission: "reports.view" },
  { label: "Users", href: "/dashboard/users", icon: <Shield size={18} />, permission: "users.view" },
  { label: "Audit Logs", href: "/dashboard/audit", icon: <Shield size={18} />, permission: "audit.view" },
  { label: "Settings", href: "/dashboard/settings", icon: <Settings size={18} />, permission: "settings.view" },
]

interface SidebarProps {
  user?: {
    name: string
    email: string
    role: string
  }
}

// Filter nav items based on user's permissions
function filterNavByPermission(items: NavItem[], role: string): NavItem[] {
  return items.filter((item) => {
    if (!item.permission) return true
    const allowed = hasPermission(role, item.permission as Permission)
    if (!allowed) return false
    // Also filter children if any
    if (item.children) {
      item.children = item.children.filter((child) => {
        if (!child.permission) return true
        return hasPermission(role, child.permission as Permission)
      })
      // If no children remain, hide the parent too
      if (item.children.length === 0) return false
    }
    return true
  })
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const { collapsed, toggle: toggleSidebar } = useSidebar()
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    Business: true,
    Finance: true,
    Employees: true,
    Operations: true,
  })

  // Filter nav items by user's permissions
  const visibleNavItems = user?.role ? filterNavByPermission(navItems, user.role) : navItems

  const toggleSection = (label: string) => {
    setOpenSections((prev) => ({ ...prev, [label]: !prev[label] }))
  }

  const isActive = (href: string) => pathname === href
  const isSectionActive = (item: NavItem) => {
    if (item.href) return pathname === item.href
    return item.children?.some((child) => child.href && pathname.startsWith(child.href))
  }

  return (
    <aside
      className={`${
        collapsed ? "w-16" : "w-64"
      } bg-[var(--sidebar)] border-r border-[var(--sidebar-border)] flex flex-col h-screen fixed left-0 top-0 transition-all duration-300 z-20`}
    >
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
                Management System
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
        {visibleNavItems.map((item) => (
          <div key={item.label}>
            {item.children ? (
              <>
                <button
                  onClick={() => !collapsed && toggleSection(item.label)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
                    ${isSectionActive(item)
                      ? "bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-medium"
                      : "text-[var(--sidebar-foreground)]/70 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)]"
                    }`}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left truncate">{item.label}</span>
                      {openSections[item.label] ? (
                        <ChevronDown size={14} className="text-[var(--sidebar-foreground)]/40 flex-shrink-0" />
                      ) : (
                        <ChevronRight size={14} className="text-[var(--sidebar-foreground)]/40 flex-shrink-0" />
                      )}
                    </>
                  )}
                </button>
                {!collapsed && openSections[item.label] && (
                  <div className="ml-4 mt-0.5 space-y-0.5">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href!}
                        className={`flex items-center gap-3 px-3 py-1.5 text-sm rounded-lg transition-colors
                          ${isActive(child.href!)
                            ? "bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-medium"
                            : "text-[var(--sidebar-foreground)]/60 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)]"
                          }`}
                      >
                        {child.icon}
                        <span className="truncate">{child.label}</span>
                      </Link>
                    ))}
                  </div>
                )}
                {collapsed && (
                  <div className="ml-0 mt-0.5 space-y-0.5">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href!}
                        title={child.label}
                        className={`flex items-center justify-center px-2 py-1.5 text-sm rounded-lg transition-colors
                          ${isActive(child.href!)
                            ? "bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-medium"
                            : "text-[var(--sidebar-foreground)]/60 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)]"
                          }`}
                      >
                        {child.icon}
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <Link
                href={item.href!}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
                  ${isActive(item.href!)
                    ? "bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-medium"
                    : "text-[var(--sidebar-foreground)]/70 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)]"
                  }`}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            )}
          </div>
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
                {user?.name || "User"}
              </p>
              <p className="text-xs text-[var(--sidebar-foreground)]/60 truncate">{user?.role || "Role"}</p>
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
