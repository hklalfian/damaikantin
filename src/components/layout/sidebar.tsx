"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { signOut } from "next-auth/react"
import {
  LayoutDashboard,
  Coffee,
  ShoppingBag,
  Wind,
  Car,
  Wifi,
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
      { label: "Kolber", href: "/dashboard/business/kolber", icon: <Wifi size={18} /> },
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
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen fixed left-0 top-0">
      {/* Logo */}
      <div className="p-6 border-b border-slate-200">
        <h1 className="text-lg font-bold text-slate-900 tracking-tight">
          DAMAI KANTIN
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">Management System</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {navItems.map((item) => (
          <div key={item.label}>
            {item.children ? (
              <>
                <button
                  onClick={() => toggleSection(item.label)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors
                    ${isSectionActive(item)
                      ? "bg-indigo-50 text-indigo-700 font-medium"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  {item.icon}
                  <span className="flex-1 text-left">{item.label}</span>
                  {openSections[item.label] ? (
                    <ChevronDown size={14} className="text-slate-400" />
                  ) : (
                    <ChevronRight size={14} className="text-slate-400" />
                  )}
                </button>
                {openSections[item.label] && (
                  <div className="ml-4 mt-0.5 space-y-0.5">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href!}
                        className={`flex items-center gap-3 px-3 py-1.5 text-sm rounded-md transition-colors
                          ${isActive(child.href!)
                            ? "bg-indigo-50 text-indigo-700 font-medium"
                            : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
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
                className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors
                  ${isActive(item.href!)
                    ? "bg-indigo-50 text-indigo-700 font-medium"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            )}
          </div>
        ))}
      </nav>

      {/* User Info */}
      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">
              {user?.name || "User"}
            </p>
            <p className="text-xs text-slate-500 truncate">{user?.role || "Role"}</p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-md transition-colors"
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
