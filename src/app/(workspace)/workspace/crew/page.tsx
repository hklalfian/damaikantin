import { requireAuth } from "@/lib/auth-helpers"
import { redirect } from "next/navigation"
import { createPrismaClient } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

export default async function CrewDashboard() {
  const user = await requireAuth()

  if (!hasPermission(user.role, "dashboard.view")) {
    redirect("/login")
  }

  const prisma = createPrismaClient()

  try {
    // Get crew's assigned business unit
    const assignment = await prisma.userBusinessUnit.findFirst({
      where: { userId: user.id },
      include: { businessUnit: true },
    })

    const businessUnit = assignment?.businessUnit

    // Get today's attendance
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const attendance = await prisma.attendance.findFirst({
      where: {
        employeeId: user.id,
        attendanceDate: { gte: today, lt: tomorrow },
      },
    })

    // Get recent reports submitted by this user
    const recentReports = await prisma.report.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    })

    // Get assets in assigned unit
    const assetCount = businessUnit
      ? await prisma.asset.count({
          where: { businessUnitId: businessUnit.id },
        })
      : 0

    await prisma.$disconnect()

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)] dark:text-[var(--foreground)]">Workspace Crew</h1>
          <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)] mt-1">
            {businessUnit ? `${businessUnit.name}` : "Belum ada unit assignment"}
          </p>
        </div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[var(--card)] dark:bg-[var(--card)] rounded-lg border border-[var(--border)] dark:border-[var(--sidebar-border)] p-5">
            <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">Status Absensi Hari Ini</p>
            <p className={`text-2xl font-bold mt-2 ${attendance ? "text-emerald-600" : "text-amber-600"}`}>
              {attendance ? attendance.status : "Belum Absen"}
            </p>
          </div>
          <div className="bg-[var(--card)] dark:bg-[var(--card)] rounded-lg border border-[var(--border)] dark:border-[var(--sidebar-border)] p-5">
            <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">Asset di Unit</p>
            <p className="text-2xl font-bold mt-2 text-blue-600">{assetCount}</p>
          </div>
          <div className="bg-[var(--card)] dark:bg-[var(--card)] rounded-lg border border-[var(--border)] dark:border-[var(--sidebar-border)] p-5">
            <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">Laporan Dikirim</p>
            <p className="text-2xl font-bold mt-2 text-purple-600">{recentReports.length}</p>
          </div>
        </div>

        {/* Recent Reports */}
        <div className="bg-[var(--card)] dark:bg-[var(--card)] rounded-lg border border-[var(--border)] dark:border-[var(--sidebar-border)] p-6">
          <h3 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)] mb-4">
            Laporan Terakhir
          </h3>
          {recentReports.length > 0 ? (
            <div className="space-y-3">
              {recentReports.map((report) => (
                <div
                  key={report.id}
                  className="flex items-center justify-between p-3 bg-[var(--muted)] dark:bg-[var(--sidebar-accent)]/50 rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">{report.title}</p>
                    <p className="text-xs text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
                      {report.type} • {new Date(report.createdAt).toLocaleDateString("id-ID")}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs rounded-full ${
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
            <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">Belum ada laporan.</p>
          )}
        </div>
      </div>
    )
  } catch (error) {
    console.error("[Crew Dashboard] Error:", error)
    await prisma.$disconnect().catch(() => {})
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Workspace Crew</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Memuat data...</p>
        </div>
      </div>
    )
  }
}
