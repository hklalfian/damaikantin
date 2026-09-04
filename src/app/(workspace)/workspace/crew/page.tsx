import { requireAuth } from "@/lib/auth-helpers"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { formatCurrency, formatDate } from "@/lib/utils"
import { wibToday, formatWibTime, getWibParts } from "@/lib/wib"
import Link from "next/link"
import { FileText, CreditCard, DollarSign, Gift, Clock } from "lucide-react"

export default async function CrewDashboard() {
  const user = await requireAuth()

  // Crew access: must have report permissions
  if (!hasPermission(user.role, "report.view.own") && !hasPermission(user.role, "report.submit")) {
    redirect("/login")
  }

  type CrewData = Awaited<ReturnType<typeof loadCrewData>>
  let employee: CrewData["employee"] = null
  let recentReports: CrewData["recentReports"] = []
  let todayAttendance: CrewData["todayAttendance"] = null
  let jumlahPinjaman: CrewData["jumlahPinjaman"] = 0
  let loanPaymentsThisMonth: CrewData["loanPaymentsThisMonth"] = 0
  let sisaGaji: CrewData["sisaGaji"] = 0
  let gajiPokok: CrewData["gajiPokok"] = 0
  let bonus: CrewData["bonus"] = 0
  let loadFailed = false

  try {
    const data = await loadCrewData(user.id)
    employee = data.employee
    recentReports = data.recentReports
    todayAttendance = data.todayAttendance
    jumlahPinjaman = data.jumlahPinjaman
    loanPaymentsThisMonth = data.loanPaymentsThisMonth
    sisaGaji = data.sisaGaji
    gajiPokok = data.gajiPokok
    bonus = data.bonus
  } catch (error) {
    console.error("[Crew Dashboard] Error:", error)
    loadFailed = true
  }

  if (loadFailed) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Welcome back, {user.name}</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Memuat data...</p>
        </div>
      </div>
    )
  }

  const activeLoans = employee?.loans || []
  const positionLabel = employee ? `${employee.position} • ${employee.businessUnit.name}` : "Crew Workspace"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Welcome back, {user.name}</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">{positionLabel}</p>
      </div>

      {/* Attendance Status */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-[var(--muted-foreground)]">Status Absensi Hari Ini</span>
          <div className="bg-[#013434]/10 text-[#013434] p-2 rounded-md">
            <Clock size={18} />
          </div>
        </div>
        {todayAttendance ? (
          <div>
            <p className="text-2xl font-bold text-emerald-600">Hadir</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              Masuk: {todayAttendance.clockIn ? `${formatWibTime(todayAttendance.clockIn)} WIB` : "-"}
            </p>
          </div>
        ) : (
          <div>
            <p className="text-2xl font-bold text-amber-600">Belum Absen</p>
            <Link href="/workspace/crew/attendance" className="text-xs text-[#013434] hover:underline mt-1 inline-block">
              Absen sekarang →
            </Link>
          </div>
        )}
      </div>

      {/* Personal Financial Info — only visible to the crew member themselves */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Gaji Pokok</span>
            <div className="bg-emerald-50 text-emerald-600 p-2 rounded-md">
              <DollarSign size={18} />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{gajiPokok > 0 ? formatCurrency(gajiPokok) : "-"}</p>
        </div>

        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Bonus</span>
            <div className="bg-blue-50 text-blue-600 p-2 rounded-md">
              <Gift size={18} />
            </div>
          </div>
          <p className="text-2xl font-bold text-blue-600">{bonus > 0 ? formatCurrency(bonus) : "-"}</p>
        </div>

        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-[var(--muted-foreground)]">Jumlah Pinjaman</span>
            <div className="bg-amber-50 text-amber-600 p-2 rounded-md">
              <CreditCard size={18} />
            </div>
          </div>
          <p className="text-2xl font-bold text-amber-600">
            {jumlahPinjaman > 0 ? formatCurrency(jumlahPinjaman) : "Rp 0"}
          </p>
        </div>
      </div>

      {/* Sisa Gaji Bulan Ini */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-[var(--muted-foreground)]">Sisa Gaji Bulan Ini</span>
          <span className="text-2xl font-bold text-[#013434]">{formatCurrency(sisaGaji)}</span>
        </div>
        <p className="text-xs text-[var(--muted-foreground)] mt-2">
          Gaji Pokok + Bonus - Cicilan Bulan Ini ({formatCurrency(loanPaymentsThisMonth)})
        </p>
      </div>

      {/* Loan Details */}
      {activeLoans.length > 0 && (
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
          <h3 className="text-lg font-semibold text-[var(--foreground)] mb-4">Detail Pinjaman</h3>
          <div className="space-y-3">
            {activeLoans.map((loan) => (
              <div key={loan.id} className="p-4 bg-[var(--muted)] rounded-lg border border-[var(--border)]">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">Pinjaman {formatDate(loan.loanDate)}</p>
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      Pokok: {formatCurrency(Number(loan.principalAmount))} • Cicilan: {formatCurrency(Number(loan.installmentAmount))}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs rounded-full font-medium ${
                      loan.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-700"
                        : loan.status === "PENDING"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {loan.status}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-[var(--border)]">
                  <span className="text-sm text-[var(--muted-foreground)]">Sisa Saldo</span>
                  <span className="text-sm font-bold text-amber-600">
                    {formatCurrency(Number(loan.remainingBalance))}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LAPOR SAMA PAKWA */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileText size={20} className="text-[#013434]" />
            <h3 className="text-lg font-semibold text-[var(--foreground)]">LAPOR SAMA PAKWA</h3>
          </div>
          {hasPermission(user.role, "report.submit") && (
            <Link
              href="/workspace/crew/reports"
              className="px-4 py-2 bg-[#013434] text-white rounded-md text-sm font-medium hover:bg-[#072122] transition-colors"
            >
              Buat Laporan
            </Link>
          )}
        </div>

        {recentReports.length > 0 ? (
          <div className="space-y-3">
            {recentReports.map((report) => (
              <div key={report.id} className="flex items-center justify-between p-3 bg-[var(--muted)] rounded-lg">
                <div>
                  <p className="text-sm font-medium text-[var(--foreground)]">{report.title}</p>
                  <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {report.type} • {formatDate(report.createdAt)}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 text-xs rounded-full font-medium ${
                    report.status === "APPROVED"
                      ? "bg-emerald-100 text-emerald-700"
                      : report.status === "REJECTED"
                      ? "bg-red-100 text-red-700"
                      : report.status === "UNDER_REVIEW"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-[var(--muted)] text-[var(--foreground)]"
                  }`}
                >
                  {report.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">
            Belum ada laporan. Klik &quot;Buat Laporan&quot; untuk mengirim laporan.
          </p>
        )}
      </div>
    </div>
  )
}

async function loadCrewData(userId: string) {
  // Get crew's employee profile
  const employee = await prisma.employee.findUnique({
    where: { linkedUserId: userId },
    include: {
      businessUnit: true,
      loans: {
        where: { status: { in: ["ACTIVE", "PARTIALLY_PAID", "APPROVED", "PENDING"] } },
        include: { payments: true },
        orderBy: { createdAt: "desc" },
      },
    },
  })

  // Get recent reports
  const recentReports = await prisma.report.findMany({
    where: { authorId: userId },
    orderBy: { createdAt: "desc" },
    take: 5,
  })

  // Get today's attendance status — "today" = WIB calendar day, matched
  // against the UTC-encoded date used when clocking in
  const todayAttendance = employee
    ? await prisma.attendance.findFirst({
        where: {
          employeeId: employee.id,
          attendanceDate: wibToday(),
        },
      })
    : null

  const activeLoans = employee?.loans || []
  const jumlahPinjaman = activeLoans.reduce((sum, l) => sum + Number(l.principalAmount), 0)

  // Calculate loan payments made this month (WIB calendar month)
  const wibNow = getWibParts(new Date())
  const startOfMonth = new Date(Date.UTC(wibNow.year, wibNow.month - 1, 1))
  const endOfMonth = new Date(Date.UTC(wibNow.year, wibNow.month, 0, 23, 59, 59))

  const loanPaymentsThisMonth = activeLoans.reduce((total, loan) => {
    const paymentsThisMonth = loan.payments.filter((p) => {
      const paymentDate = new Date(p.paymentDate)
      return paymentDate >= startOfMonth && paymentDate <= endOfMonth
    })
    return total + paymentsThisMonth.reduce((sum, p) => sum + Number(p.amount), 0)
  }, 0)

  // Calculate remaining salary (salary + bonus - total loan payments this month)
  const gajiPokok = employee ? Number(employee.salary) : 0
  const bonus = employee ? Number(employee.bonus) : 0
  const sisaGaji = Math.max(0, gajiPokok + bonus - loanPaymentsThisMonth)

  return {
    employee,
    recentReports,
    todayAttendance,
    jumlahPinjaman,
    loanPaymentsThisMonth,
    sisaGaji,
    gajiPokok,
    bonus,
  }
}
