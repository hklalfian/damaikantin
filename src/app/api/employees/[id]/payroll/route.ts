import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/employees/[id]/payroll?month=YYYY-MM
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = session.user as { role: string }
  if (!hasPermission(user.role, "employees.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const { searchParams } = new URL(request.url)
  const month = searchParams.get("month") // YYYY-MM

  if (!month) {
    return NextResponse.json({ error: "Bulan diperlukan" }, { status: 400 })
  }

  const [year, monthNum] = month.split("-").map(Number)
  const startDate = new Date(year, monthNum - 1, 1)
  const endDate = new Date(year, monthNum, 0) // last day of month
  const daysInMonth = endDate.getDate()

  const employee = await prisma.employee.findUnique({
    where: { id },
  })

  if (!employee || !employee.salary) {
    return NextResponse.json({ error: "Karyawan atau data gaji tidak ditemukan" }, { status: 404 })
  }

  // 1. Get absences
  const absences = await prisma.attendance.count({
    where: {
      employeeId: id,
      attendanceDate: {
        gte: startDate,
        lte: endDate,
      },
      status: "ABSENT",
    },
  })

  // 2. Get active loan installments
  const loans = await prisma.employeeLoan.findMany({
    where: {
      employeeId: id,
      status: { in: ["ACTIVE", "PARTIALLY_PAID"] },
    },
  })

  // Cicilan bulan berjalan diasumsikan `installmentAmount`
  const totalLoanDeduction = loans.reduce((acc, loan) => acc + Number(loan.installmentAmount), 0)

  // 3. Calculation
  const basicSalary = Number(employee.salary)
  const rateHarian = basicSalary / daysInMonth
  const potonganAbsensi = rateHarian * absences
  const bonus = Number(employee.bonus || 0)

  const sisaGaji = basicSalary - potonganAbsensi - totalLoanDeduction + bonus

  return NextResponse.json({
    success: true,
    data: {
      employeeName: employee.fullName,
      month,
      daysInMonth,
      basicSalary,
      rateHarian,
      absences,
      potonganAbsensi,
      totalLoanDeduction,
      bonus,
      sisaGaji
    }
  })
}
