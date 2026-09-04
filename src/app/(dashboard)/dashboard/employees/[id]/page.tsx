import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatCurrency, formatDate } from "@/lib/utils"
import { hasPermission, getScopeLevel } from "@/lib/permissions"
import { getSession } from "@/lib/auth-helpers"
import Link from "next/link"
import { ArrowLeft, User, Briefcase, Calendar, Phone, MapPin, DollarSign } from "lucide-react"
import EditAccountForm from "@/components/edit-account-form"

export default async function EmployeeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const role = session.user.role
  if (!hasPermission(role, "employees.view")) {
    redirect("/dashboard")
  }

  const { id } = await params
  const { tab } = await searchParams

  const activeTab = tab === "account" ? "account" : "info"

  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      businessUnit: true,
      linkedUser: {
        include: {
          role: { select: { name: true } },
        },
      },
    },
  })

  if (!employee) {
    redirect("/dashboard/employees")
  }

  // Scoped users may only open employees from their own business units
  const scopeLevel = getScopeLevel(role)
  if (
    scopeLevel !== "global" &&
    session.user.businessUnitIds.length > 0 &&
    !session.user.businessUnitIds.includes(employee.businessUnitId)
  ) {
    redirect("/dashboard/employees")
  }

  const canEdit = hasPermission(role, "users.edit")
  const canViewFinancial = role === "OWNER" || role === "FINANCE" || role === "DEVELOPER" || role === "DEV"

  const statusColors: Record<string, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700",
    INACTIVE: "bg-[var(--muted)] text-[var(--muted-foreground)]",
    LEAVE: "bg-amber-50 text-amber-700",
  }

  const infoRows = [
    { icon: <User size={16} />, label: "Kode Karyawan", value: employee.employeeCode },
    { icon: <User size={16} />, label: "Nama Lengkap", value: employee.fullName },
    { icon: <Briefcase size={16} />, label: "Posisi", value: employee.position },
    { icon: <Briefcase size={16} />, label: "Business Unit", value: employee.businessUnit.name },
    { icon: <Calendar size={16} />, label: "Tanggal Bergabung", value: formatDate(employee.joinDate) },
    { icon: <Calendar size={16} />, label: "Tanggal Lahir", value: employee.birthDate ? formatDate(employee.birthDate) : "-" },
    { icon: <Phone size={16} />, label: "Telepon", value: employee.phone || "-" },
    { icon: <MapPin size={16} />, label: "Alamat", value: employee.address || "-" },
    { icon: <Phone size={16} />, label: "Kontak Darurat", value: employee.emergencyContact || "-" },
  ]

  if (canViewFinancial) {
    infoRows.push(
      { icon: <DollarSign size={16} />, label: "Gaji", value: employee.salary ? formatCurrency(Number(employee.salary)) : "-" },
      { icon: <DollarSign size={16} />, label: "Bonus", value: employee.bonus ? formatCurrency(Number(employee.bonus)) : "-" },
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/employees"
            className="p-2 rounded-lg hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-[var(--foreground)]">{employee.fullName}</h1>
            <p className="text-sm text-[var(--muted-foreground)] mt-1">
              {employee.employeeCode} • {employee.position} • {employee.businessUnit.name}
            </p>
          </div>
        </div>
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusColors[employee.employmentStatus] || "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
          {employee.employmentStatus}
        </span>
      </div>

      {/* Tabs */}
      <div className="border-b border-[var(--border)]">
        <nav className="flex gap-1">
          <Link
            href={`/dashboard/employees/${id}?tab=info`}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
              activeTab === "info"
                ? "text-[#013434] border-b-2 border-[#013434] bg-[#eadfc7]/30"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]"
            }`}
          >
            Info Karyawan
          </Link>
          <Link
            href={`/dashboard/employees/${id}?tab=account`}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
              activeTab === "account"
                ? "text-[#013434] border-b-2 border-[#013434] bg-[#eadfc7]/30"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]"
            }`}
          >
            Account
          </Link>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === "info" ? (
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {infoRows.map((row, idx) => (
              <div key={idx} className="flex items-start gap-3 py-2 border-b border-[var(--border)] last:border-0">
                <span className="text-[var(--muted-foreground)] mt-0.5">{row.icon}</span>
                <div className="flex-1">
                  <p className="text-xs text-[var(--muted-foreground)]">{row.label}</p>
                  <p className="text-sm font-medium text-[var(--foreground)] mt-0.5">{row.value}</p>
                </div>
              </div>
            ))}
          </div>

          {employee.notes && (
            <div className="mt-6 pt-4 border-t border-[var(--border)]">
              <p className="text-xs text-[var(--muted-foreground)] mb-1">Catatan</p>
              <p className="text-sm text-[var(--foreground)]">{employee.notes}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-2xl">
          <EditAccountForm
            userId={employee.linkedUserId}
            employeeName={employee.fullName}
            employeeCode={employee.employeeCode}
            canEdit={canEdit}
          />
        </div>
      )}
    </div>
  )
}
