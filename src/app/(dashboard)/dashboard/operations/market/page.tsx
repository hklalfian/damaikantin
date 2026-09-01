import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { formatDate } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import { Truck, Zap } from "lucide-react"

export default async function MarketOperationsPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "operations.view")) {
    redirect("/dashboard")
  }

  const marketUnit = await prisma.businessUnit.findUnique({
    where: { code: "MARKET" },
  })

  if (!marketUnit) {
    redirect("/dashboard")
  }

  const [mobilityRecords, electricityRecords] = await Promise.all([
    prisma.mobilityRecord.findMany({
      where: { businessUnitId: marketUnit.id },
      orderBy: { recordDate: "desc" },
      take: 10,
    }),
    prisma.electricityRecord.findMany({
      where: { businessUnitId: marketUnit.id },
      orderBy: { recordDate: "desc" },
      take: 10,
    }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Market — Operasional</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Mobilitas dan listrik Market</p>
      </div>

      {/* Status */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-5">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-md ${marketUnit.status === "OPERATIONAL" ? "bg-emerald-50 text-emerald-600" : marketUnit.status === "WARNING" ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600"}`}>
            <Truck size={20} />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--foreground)]">Status Operasional</p>
            <p className="text-lg font-bold text-[var(--foreground)]">{marketUnit.status}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mobility */}
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Truck size={18} className="text-blue-600" />
            <h3 className="text-lg font-semibold text-[var(--foreground)]">Mobilitas</h3>
          </div>
          {mobilityRecords.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)] py-8 text-center">Belum ada data mobilitas.</p>
          ) : (
            <div className="space-y-2">
              {mobilityRecords.map((record) => (
                <div key={record.id} className="flex items-center justify-between p-3 bg-[var(--muted)] rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">{formatDate(record.recordDate)}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">{record.usage || record.notes || "-"}</p>
                  </div>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${record.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                    {record.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Electricity */}
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Zap size={18} className="text-amber-600" />
            <h3 className="text-lg font-semibold text-[var(--foreground)]">Listrik</h3>
          </div>
          {electricityRecords.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)] py-8 text-center">Belum ada data listrik.</p>
          ) : (
            <div className="space-y-2">
              {electricityRecords.map((record) => (
                <div key={record.id} className="flex items-center justify-between p-3 bg-[var(--muted)] rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">{formatDate(record.recordDate)}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">Meter: {record.meterReading?.toString() || "-"} | Usage: {record.usageReading?.toString() || "-"}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
