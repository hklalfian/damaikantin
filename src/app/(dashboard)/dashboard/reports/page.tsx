import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth-helpers"
import { hasPermission } from "@/lib/permissions"
import ReviewReports from "./review-reports"
import ExportReports from "./export-reports"

export default async function ReportsPage() {
  const session = await getSession()
  if (!session?.user) redirect("/login")

  const role = session.user.role
  if (!hasPermission(role, "reports.view")) {
    redirect("/dashboard")
  }

  const canReview = hasPermission(role, "report.review") || hasPermission(role, "report.view.all")
  const canExport = hasPermission(role, "finance.export")

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Reports</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Tinjau laporan masuk dan export data</p>
      </div>

      {canReview && <ReviewReports />}

      {canExport ? (
        <ExportReports />
      ) : (
        !canReview && (
          <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-10 text-center text-sm text-[var(--muted-foreground)]">
            Anda tidak memiliki akses ke modul ini.
          </div>
        )
      )}
    </div>
  )
}
