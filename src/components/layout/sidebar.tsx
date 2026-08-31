"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { useTheme } from "@/lib/theme-context"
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
} from "lucide-react"
import { useState } from "react"

interface NavItem {
  label: string
  href?: string
  icon: React.ReactNode
  children?: NavItem[]
  permission?: string
}

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard size={18} /> },
  {
    label: "Business",
    icon: <Building2 size={18} />,
    children: [
      { label: "Cafe & Dapur", href: "/dashboard/business/cafe-dapur", icon: <Coffee size={18} /> },
      { label: "Market", href: "/dashboard/business/market", icon: <ShoppingBag size={18} /> },
      { label: "Flying Fox", href: "/dashboard/business/flying-fox", icon: <Wind size={18} /> },
      { label: "ATV & Scooter", href: "/dashboard/business/atv-scooter", icon: <Car size={18} /> },
      { label: "Kolam Renang", href: "/dashboard/business/kolam-renang", icon: <Droplets size={18} /> },
    ],
  },
  {
    label: "Finance",
    icon: <DollarSign size={18} />,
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
    children: [
      { label: "Data Karyawan", href: "/dashboard/employees", icon: <Users size={18} /> },
      { label: "Absensi", href: "/dashboard/employees/attendance", icon: <UserCheck size={18} /> },
      { label: "Pinjaman", href: "/dashboard/employees/loans", icon: <CreditCard size={18} /> },
    ],
  },
  { label: "Assets", href: "/dashboard/assets", icon: <Package size={18} /> },
  {
    label: "Operations",
    icon: <Truck size={18} />,
    children: [
      { label: "Market", href: "/dashboard/operations/market", icon: <ShoppingBag size={18} /> },
      { label: "Cafe", href: "/dashboard/operations/cafe", icon: <Coffee size={18} /> },
    ],
  },
  { label: "Reports", href: "/dashboard/reports", icon: <FileText size={18} /> },
  { label: "Users", href: "/dashboard/users", icon: <Shield size={18} /> },
  { label: "Audit Logs", href: "/dashboard/audit", icon: <Shield size={18} /> },
  { label: "Settings", href: "/dashboard/settings", icon: <Settings size={18} /> },
]

interface SidebarProps {
  user?: {
    name: string
    email: string
    role: string
  }
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    Business: true,
    Finance: true,
    Employees: true,
    Operations: true,
  })

  const toggleSection = (label: string) => {
    setOpenSections((prev) => ({ ...prev, [label]: !prev[label] }))
  }

  const isActive = (href: string) => pathname === href
  const isSectionActive = (item: NavItem) => {
    if (item.href) return pathname === item.href
    return item.children?.some((child) => child.href && pathname.startsWith(child.href))
  }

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
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Management System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {navItems.map((item) => (
          <div key={item.label}>
            {item.children ? (
              <>
                <button
                  onClick={() => toggleSection(item.label)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
                    ${isSectionActive(item)
                      ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-medium"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                    }`}
                >
                  {item.icon}
                  <span className="flex-1 text-left">{item.label}</span>
                  {openSections[item.label] ? (
                    <ChevronDown size={14} className="text-slate-400 dark:text-slate-500" />
                  ) : (
                    <ChevronRight size={14} className="text-slate-400 dark:text-slate-500" />
                  )}
                </button>
                {openSections[item.label] && (
                  <div className="ml-4 mt-0.5 space-y-0.5">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href!}
                        className={`flex items-center gap-3 px-3 py-1.5 text-sm rounded-lg transition-colors
                          ${isActive(child.href!)
                            ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-medium"
                            : "text-slate-500 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300"
                          }`}
                      >
                        {child.icon}
                        <span>{child.label}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <Link
                href={item.href!}
                className={`flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
                  ${isActive(item.href!)
                    ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-medium"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                  }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            )}
          </div>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        {/* Dark Mode Toggle */}
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors
            text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
        </button>

        {/* User Info */}
        <div className="flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
              {user?.name || "User"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.role || "Role"}</p>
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
