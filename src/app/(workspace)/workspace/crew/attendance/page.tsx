"use client"

import { useCallback, useEffect, useState } from "react"
import { Clock, CheckCircle, AlertTriangle, Loader2 } from "lucide-react"
import { getWibParts, formatWibTime } from "@/lib/wib"

interface AttendanceRecord {
  date: string
  status: string
  clockIn: string | null
  clockOut: string | null
  attendanceStatus: string
  notes: string | null
}

interface EmployeeInfo {
  id: string
  fullName: string
  employeeCode: string
  businessUnit: { name: string }
}

interface AttendanceSummary {
  total: number
  onTime: number
  late: number
  veryLate: number
  absent: number
}

export default function CrewAttendancePage() {
  const wibNow = getWibParts(new Date())
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [employee, setEmployee] = useState<EmployeeInfo | null>(null)
  const [summary, setSummary] = useState<AttendanceSummary>({
    total: 0,
    onTime: 0,
    late: 0,
    veryLate: 0,
    absent: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isClockingIn, setIsClockingIn] = useState(false)
  const [clockInError, setClockInError] = useState("")
  const [clockInSuccess, setClockInSuccess] = useState(false)

  const [currentMonth, setCurrentMonth] = useState(wibNow.month)
  const [currentYear, setCurrentYear] = useState(wibNow.year)

  const fetchAttendance = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/crew/attendance?month=${currentMonth}&year=${currentYear}`)
      if (res.ok) {
        const data = await res.json()
        setRecords(data.data.records || [])
        setEmployee(data.data.employee)
        setSummary(data.data.summary)
      }
    } catch (error) {
      console.error("Failed to fetch attendance:", error)
    }
    setIsLoading(false)
  }, [currentMonth, currentYear])

  useEffect(() => {
    // Defer so setState is not called synchronously from the effect body
    // (react-hooks/set-state-in-effect)
    const id = setTimeout(() => {
      void fetchAttendance()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchAttendance])

  async function handleClockIn() {
    setIsClockingIn(true)
    setClockInError("")
    setClockInSuccess(false)

    try {
      const res = await fetch("/api/crew/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clock_in" }),
      })

      const data = await res.json()

      if (!res.ok) {
        setClockInError(data.error || "Gagal melakukan absensi")
      } else {
        setClockInSuccess(true)
        fetchAttendance() // Refresh data
      }
    } catch {
      setClockInError("Terjadi kesalahan. Silakan coba lagi.")
    }
    setIsClockingIn(false)
  }

  // Generate calendar grid
  function getDaysInMonth(month: number, year: number) {
    return new Date(year, month, 0).getDate()
  }

  function getStatusColor(status: string): string {
    switch (status) {
      case "ON_TIME":
      case "PRESENT":
        return "bg-emerald-100 border-emerald-300 text-emerald-700"
      case "LATE":
        return "bg-yellow-100 border-yellow-300 text-yellow-700"
      case "VERY_LATE":
        return "bg-red-100 border-red-300 text-red-700"
      case "ABSENT":
        return "bg-gray-800 border-gray-900 text-white"
      case "LEAVE":
        return "bg-blue-100 border-blue-300 text-blue-700"
      case "SICK":
        return "bg-purple-100 border-purple-300 text-purple-700"
      default:
        return "bg-gray-50 border-gray-200 text-gray-400"
    }
  }

  function getStatusLabel(status: string): string {
    switch (status) {
      case "ON_TIME": return "Hadir Tepat Waktu"
      case "PRESENT": return "Hadir"
      case "LATE": return "Terlambat"
      case "VERY_LATE": return "Sangat Terlambat"
      case "ABSENT": return "Tidak Hadir"
      case "LEAVE": return "Cuti"
      case "SICK": return "Sakit"
      default: return "-"
    }
  }

  const daysInMonth = getDaysInMonth(currentMonth, currentYear)
  const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay()
  const isCurrentMonth = currentMonth === wibNow.month && currentYear === wibNow.year
  // Day cells are compared against the WIB calendar date
  const wibTodayRef = new Date(Date.UTC(wibNow.year, wibNow.month - 1, wibNow.day))

  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ]

  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]

  // Extract YYYY-MM-DD from date string or Date — avoids timezone drift
  function toDateStr(val: string | Date): string {
    const s = typeof val === "string" ? val : val.toISOString()
    return s.slice(0, 10) // "2026-09-01" from ISO string
  }

  // "Today" follows the WIB calendar day (records are stored that way), so a
  // user in another timezone still sees the correct status.
  const todayStr = `${wibNow.year}-${String(wibNow.month).padStart(2, '0')}-${String(wibNow.day).padStart(2, '0')}`
  const todayRecord = records.find((r) => toDateStr(r.date) === todayStr)

  const hasClockedInToday = !!todayRecord

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">
            Absensi Harian
          </h1>
          {employee && (
            <p className="text-sm text-[var(--muted-foreground)] mt-1">
              {employee.fullName} • {employee.employeeCode} • {employee.businessUnit.name}
            </p>
          )}
        </div>

        {/* Clock In Button */}
        {!hasClockedInToday && (
          <button
            onClick={handleClockIn}
            disabled={isClockingIn || !employee}
            className="flex items-center gap-2 px-6 py-3 bg-[#013434] text-white rounded-lg font-medium hover:bg-[#072122] transition-colors disabled:opacity-50"
          >
            {isClockingIn ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <Clock size={20} />
                Absen Sekarang
              </>
            )}
          </button>
        )}

        {hasClockedInToday && (
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg">
            <CheckCircle size={20} />
            <span className="font-medium">Sudah Absen Hari Ini</span>
          </div>
        )}
      </div>

      {/* Error/Success Messages */}
      {clockInError && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
          <AlertTriangle size={20} />
          {clockInError}
        </div>
      )}

      {clockInSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg flex items-center gap-2">
          <CheckCircle size={20} />
          Absensi berhasil! Status: {getStatusLabel(todayRecord?.attendanceStatus || "PRESENT")}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
          <p className="text-sm text-[var(--muted-foreground)]">Total Hadir</p>
          <p className="text-2xl font-bold text-[var(--foreground)] mt-1">{summary.total}</p>
        </div>
        <div className="bg-emerald-50 rounded-lg border border-emerald-200 p-4">
          <p className="text-sm text-emerald-700">Tepat Waktu</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{summary.onTime}</p>
        </div>
        <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-4">
          <p className="text-sm text-yellow-700">Terlambat</p>
          <p className="text-2xl font-bold text-yellow-600 mt-1">{summary.late}</p>
        </div>
        <div className="bg-red-50 rounded-lg border border-red-200 p-4">
          <p className="text-sm text-red-700">Sangat Terlambat</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{summary.veryLate}</p>
        </div>
        <div className="bg-gray-800 rounded-lg border border-gray-900 p-4">
          <p className="text-sm text-gray-300">Tidak Hadir</p>
          <p className="text-2xl font-bold text-white mt-1">{summary.absent}</p>
        </div>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
        <button
          onClick={() => {
            if (currentMonth === 1) {
              setCurrentMonth(12)
              setCurrentYear(currentYear - 1)
            } else {
              setCurrentMonth(currentMonth - 1)
            }
          }}
          className="px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)] rounded-lg transition-colors"
        >
          ← Sebelumnya
        </button>
        <h2 className="text-lg font-semibold text-[var(--foreground)]">
          {monthNames[currentMonth - 1]} {currentYear}
        </h2>
        <button
          onClick={() => {
            if (currentMonth === 12) {
              setCurrentMonth(1)
              setCurrentYear(currentYear + 1)
            } else {
              setCurrentMonth(currentMonth + 1)
            }
          }}
          className="px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)] rounded-lg transition-colors"
        >
          Selanjutnya →
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={32} className="animate-spin text-[var(--muted-foreground)]" />
          </div>
        ) : (
          <>
            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-2 mb-2">
              {dayNames.map((day) => (
                <div key={day} className="text-center text-xs font-medium text-[var(--muted-foreground)] py-2">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-2">
              {/* Empty cells for offset */}
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}

              {/* Day cells */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const cellRef = new Date(Date.UTC(currentYear, currentMonth - 1, day))
                const isToday = isCurrentMonth && day === wibNow.day
                const isFuture = cellRef > wibTodayRef

                // Find attendance record for this day
                const targetStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                const record = records.find((r) => toDateStr(r.date) === targetStr)

                let bgColor = "bg-gray-50 border-gray-200 text-gray-400"
                let statusLabel = "-"

                if (isFuture) {
                  bgColor = "bg-gray-50 border-gray-200 text-gray-300"
                  statusLabel = ""
                } else if (record) {
                  bgColor = getStatusColor(record.attendanceStatus)
                  statusLabel = getStatusLabel(record.attendanceStatus)
                } else if (isCurrentMonth && cellRef < wibTodayRef) {
                  // Past day with no record = absent
                  bgColor = "bg-gray-800 border-gray-900 text-white"
                  statusLabel = "Tidak Hadir"
                }

                return (
                  <div
                    key={day}
                    className={`relative aspect-square rounded-lg border-2 flex flex-col items-center justify-center cursor-default transition-all ${bgColor} ${isToday ? "ring-2 ring-[#013434] ring-offset-2" : ""}`}
                    title={statusLabel ? `${day} ${monthNames[currentMonth - 1]}: ${statusLabel}` : undefined}
                  >
                    <span className={`text-lg font-bold ${bgColor.includes("white") ? "text-white" : ""}`}>
                      {day}
                    </span>
                    {record && record.clockIn && (
                      <span className={`text-[10px] mt-0.5 ${bgColor.includes("white") ? "text-gray-300" : "text-current opacity-70"}`}>
                        {formatWibTime(new Date(record.clockIn))}
                      </span>
                    )}
                    {isToday && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#013434] rounded-full" />
                    )}
                  </div>
                )
              })}
            </div>

            {/* Legend */}
            <div className="mt-6 pt-4 border-t border-[var(--border)]">
              <p className="text-xs font-medium text-[var(--muted-foreground)] mb-3">Keterangan Warna:</p>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-emerald-100 border border-emerald-300 rounded" />
                  <span className="text-xs text-[var(--muted-foreground)]">Tepat Waktu (07:45 - 08:15)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-yellow-100 border border-yellow-300 rounded" />
                  <span className="text-xs text-[var(--muted-foreground)]">Terlambat (08:16 - 08:45)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-red-100 border border-red-300 rounded" />
                  <span className="text-xs text-[var(--muted-foreground)]">Sangat Terlambat (08:46 - 09:15)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-gray-800 border border-gray-900 rounded" />
                  <span className="text-xs text-[var(--muted-foreground)]">Tidak Hadir / Setelah 09:16</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
