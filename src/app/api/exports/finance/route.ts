import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "finance.export")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { format, reportType, startDate, endDate } = body

    // Build where clause
    const where: Record<string, unknown> = { status: "ACTIVE" }
    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {}
      if (startDate) dateFilter.gte = new Date(startDate)
      if (endDate) dateFilter.lte = new Date(endDate)
      where.transactionDate = dateFilter
    }

    let data: Array<Record<string, unknown>> = []
    let title = ""

    switch (reportType) {
      case "finance":
      case "income": {
        const records = await prisma.income.findMany({
          where: reportType === "income" ? where : { ...where },
          include: { businessUnit: true },
          orderBy: { transactionDate: "desc" },
        })
        data = records.map((r) => ({
          tanggal: r.transactionDate,
          unit: r.businessUnit.name,
          kategori: r.category,
          deskripsi: r.description,
          jumlah: Number(r.amount),
          metode: r.paymentMethod,
          referensi: r.reference,
        }))
        title = "Laporan Pemasukan"
        break
      }
      case "expense": {
        const records = await prisma.expense.findMany({
          where,
          include: { businessUnit: true },
          orderBy: { transactionDate: "desc" },
        })
        data = records.map((r) => ({
          tanggal: r.transactionDate,
          unit: r.businessUnit.name,
          kategori: r.category,
          vendor: r.vendor,
          deskripsi: r.description,
          jumlah: Number(r.amount),
          metode: r.paymentMethod,
        }))
        title = "Laporan Pengeluaran"
        break
      }
      case "employees": {
        const records = await prisma.employee.findMany({
          include: { businessUnit: true },
          orderBy: { fullName: "asc" },
        })
        data = records.map((r) => ({
          kode: r.employeeCode,
          nama: r.fullName,
          unit: r.businessUnit.name,
          posisi: r.position,
          status: r.employmentStatus,
        }))
        title = "Laporan Karyawan"
        break
      }
      case "attendance": {
        const records = await prisma.attendance.findMany({
          include: { employee: { select: { fullName: true, employeeCode: true } } },
          orderBy: { attendanceDate: "desc" },
          take: 500,
        })
        data = records.map((r) => ({
          tanggal: r.attendanceDate,
          karyawan: r.employee.fullName,
          kode: r.employee.employeeCode,
          status: r.status,
          clockIn: r.clockIn,
          clockOut: r.clockOut,
        }))
        title = "Laporan Absensi"
        break
      }
      case "loans": {
        const records = await prisma.employeeLoan.findMany({
          include: { employee: { select: { fullName: true, employeeCode: true } } },
          orderBy: { createdAt: "desc" },
        })
        data = records.map((r) => ({
          karyawan: r.employee.fullName,
          tanggal: r.loanDate,
          pokok: Number(r.principalAmount),
          cicilan: Number(r.installmentAmount),
          sisa: Number(r.remainingBalance),
          status: r.status,
        }))
        title = "Laporan Pinjaman"
        break
      }
      case "assets": {
        const records = await prisma.asset.findMany({
          include: { businessUnit: true },
          orderBy: { createdAt: "desc" },
        })
        data = records.map((r) => ({
          kode: r.assetCode,
          nama: r.name,
          kategori: r.category,
          unit: r.businessUnit.name,
          kondisi: r.condition,
          status: r.status,
          nilai: r.purchaseValue ? Number(r.purchaseValue) : null,
        }))
        title = "Laporan Aset"
        break
      }
      default: {
        return NextResponse.json({ error: "Tipe report tidak valid" }, { status: 400 })
      }
    }

    // Log the export
    await prisma.exportLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        module: reportType,
        format: format.toUpperCase(),
        filters: { startDate, endDate, reportType },
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "EXPORT",
        module: reportType,
        recordType: "Export",
        newValue: { format, reportType, recordCount: data.length },
        ipAddress: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    if (format === "excel") {
      // Generate Excel using ExcelJS
      const ExcelJS = await import("exceljs")
      const workbook = new ExcelJS.default.Workbook()
      const sheet = workbook.addWorksheet(title)

      // Add title
      sheet.mergeCells("A1:F1")
      const titleCell = sheet.getCell("A1")
      titleCell.value = `DAMAI KANTIN — ${title}`
      titleCell.font = { size: 14, bold: true }
      titleCell.alignment = { horizontal: "center" }

      if (data.length > 0) {
        // Add headers
        const headers = Object.keys(data[0])
        const headerRow = sheet.addRow(headers)
        headerRow.font = { bold: true }
        headerRow.eachCell((cell) => {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "4F46E5" } }
          cell.font = { color: { argb: "FFFFFF" }, bold: true }
        })

        // Add data rows
        data.forEach((row) => {
          sheet.addRow(Object.values(row))
        })

        // Auto-fit columns
        sheet.columns.forEach((col) => {
          col.width = 18
        })
      }

      const buffer = await workbook.xlsx.writeBuffer()
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="DAMAI_KANTIN_${reportType.toUpperCase()}.xlsx"`,
        },
      })
    } else {
      // Generate PDF using simple HTML-based approach
      const totalAmount = data.reduce((sum, row) => sum + (Number(row.jumlah) || Number(row.nilai) || 0), 0)

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { color: #4F46E5; font-size: 18px; }
            h2 { color: #333; font-size: 14px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
            th { background-color: #4F46E5; color: white; }
            tr:nth-child(even) { background-color: #f9f9f9; }
            .total { font-weight: bold; margin-top: 20px; }
            .footer { margin-top: 30px; font-size: 10px; color: #666; text-align: center; }
          </style>
        </head>
        <body>
          <h1>DAMAI KANTIN</h1>
          <h2>${title}</h2>
          <p>Tanggal: ${new Date().toLocaleDateString("id-ID")}</p>
          ${data.length > 0 ? `
          <table>
            <thead>
              <tr>${Object.keys(data[0]).map((key) => `<th>${key}</th>`).join("")}</tr>
            </thead>
            <tbody>
              ${data.map((row) => `<tr>${Object.values(row).map((val) => `<td>${val || "-"}</td>`).join("")}</tr>`).join("")}
            </tbody>
          </table>
          ` : "<p>Tidak ada data.</p>"}
          <p class="total">Total Record: ${data.length}</p>
          <div class="footer">
            <p>DAMAI KANTIN — Sistem Manajemen Bisnis</p>
            <p>Generated: ${new Date().toLocaleString("id-ID")}</p>
          </div>
        </body>
        </html>
      `

      return new NextResponse(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": `attachment; filename="DAMAI_KANTIN_${reportType.toUpperCase()}.html"`,
        },
      })
    }
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json({ error: "Gagal generate laporan" }, { status: 500 })
  }
}
